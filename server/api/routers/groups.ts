/** Groups, membership and leaderboards. */
import { TRPCError } from "@trpc/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { groupMembersTable } from "@/server/db/schema";
import {
  DraftGroup,
  GroupIdentity,
  GroupSearch,
  JoinCode,
  JoinPosse,
  LeaderboardPeriod,
} from "@/server/models/inputs";
import {
  FoundGroup,
  Group,
  GroupDetails,
  LeaderboardRow,
} from "@/server/models/responses";
import {
  biggestFanId,
  currentStreak,
  gameToday,
  mvpId,
  scoreRound,
  weekStart,
} from "../scoring";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { getJoinTimes } from "../members";

const profileColumns = { id: true, username: true, avatarUrl: true } as const;

/** Every group the user belongs to (RLS hides the rest). */
const getGroups = protectedProcedure
  .output(Group.array())
  .query(({ ctx }) =>
    ctx.db.query.groupsTable.findMany({ orderBy: { name: "asc" } }),
  );

const getGroup = protectedProcedure
  .input(GroupIdentity)
  .output(GroupDetails)
  .query(async ({ ctx, input }) => {
    const group = await ctx.db.query.groupsTable.findFirst({
      where: { id: input.groupId },
      with: { members: { columns: profileColumns } },
    });
    if (!group) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Group not found" });
    }
    return group;
  });

/** Creates a group with the user as its first member. */
const createGroup = protectedProcedure
  .input(DraftGroup)
  .output(Group)
  .mutation(async ({ ctx, input }) => {
    const [row] = await ctx.db.execute<{ id: string }>(
      sql`select id from create_group(${input.name}, ${input.isPublic}, ${input.neonColor})`,
    );
    const group = await ctx.db.query.groupsTable.findFirst({
      where: { id: row.id },
    });
    if (!group) throw new TRPCError({ code: "NOT_FOUND" });
    return group;
  });

/** Joins by code and returns the group's id. Joining twice is harmless. */
const joinGroup = protectedProcedure
  .input(JoinCode)
  .output(z.string())
  .mutation(async ({ ctx, input }) => {
    const [row] = await ctx.db.execute<{ id: string }>(
      sql`select id from join_group(${input.code})`,
    );
    return row.id;
  });

/** Every group whose name contains the query, up to 30. */
const searchGroups = protectedProcedure
  .input(GroupSearch)
  .output(FoundGroup.array())
  .query(async ({ ctx, input }) => {
    const rows = await ctx.db.execute<{
      id: string;
      name: string;
      is_public: boolean;
      neon_color: z.infer<typeof FoundGroup>["neonColor"];
      member_count: number;
      is_member: boolean;
    }>(sql`select * from search_groups(${input.query})`);
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      isPublic: row.is_public,
      neonColor: row.neon_color,
      memberCount: row.member_count,
      isMember: row.is_member,
    }));
  });

/** Joins a group found by searching. */
const joinPosse = protectedProcedure
  .input(JoinPosse)
  .mutation(async ({ ctx, input }) => {
    await ctx.db.execute(
      sql`select id from join_posse(${input.groupId}, ${input.code ?? null})`,
    );
  });

const leaveGroup = protectedProcedure
  .input(GroupIdentity)
  .mutation(async ({ ctx, input }) => {
    await ctx.db
      .delete(groupMembersTable)
      .where(
        and(
          eq(groupMembersTable.groupId, input.groupId),
          eq(groupMembersTable.userId, ctx.subject.id),
        ),
      );
  });

/**
 * Current members ranked by points over finished rounds. Latest is the most
 * recent finished round and weekly starts on Monday. Streaks use all rounds.
 */
const getLeaderboard = protectedProcedure
  .input(GroupIdentity.extend({ period: LeaderboardPeriod }))
  .output(LeaderboardRow.array())
  .query(async ({ ctx, input }) => {
    const group = await ctx.db.query.groupsTable.findFirst({
      where: { id: input.groupId },
      with: { members: { columns: profileColumns } },
    });
    if (!group) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Group not found" });
    }
    const rounds = await ctx.db.query.roundsTable.findMany({
      where: { groupId: group.id, phase: "revealed" },
      orderBy: { createdAt: "desc" },
      with: { roundPrompts: { with: { answers: { with: { votes: true } } } } },
    });

    const today = gameToday();
    const monday = weekStart(today);
    const counted =
      input.period === "latest"
        ? rounds.slice(0, 1)
        : input.period === "weekly"
          ? rounds.filter((round) => round.roundDate >= monday)
          : rounds;
    const joinedAt = await getJoinTimes(ctx.db, group.id);
    const scored = counted.map((round) => {
      const scores = scoreRound(round.roundPrompts);
      return { scores, mvp: mvpId(scores, joinedAt) };
    });
    const countedAnswers = counted.flatMap((round) =>
      round.roundPrompts.flatMap((rp) => rp.answers),
    );

    return group.members
      .map((profile) => {
        const datesPlayed = rounds
          .filter((round) =>
            round.roundPrompts.some((rp) =>
              rp.answers.some((a) => a.userId === profile.id),
            ),
          )
          .map((round) => round.roundDate);
        const fanId = biggestFanId(
          countedAnswers
            .filter((a) => a.userId === profile.id)
            .flatMap((a) => a.votes.map((v) => v.voterId)),
        );
        const roundsPlayed = counted.filter((round) =>
          round.roundPrompts.some((rp) =>
            rp.answers.some((a) => a.userId === profile.id),
          ),
        ).length;
        let points = 0;
        let promptWins = 0;
        let mvpDays = 0;
        for (const { scores, mvp } of scored) {
          points += scores.get(profile.id)?.points ?? 0;
          promptWins += scores.get(profile.id)?.promptWins ?? 0;
          if (mvp === profile.id) mvpDays += 1;
        }
        return {
          profile,
          points,
          promptWins,
          mvpDays,
          roundsPlayed,
          streak: currentStreak(datesPlayed, today),
          biggestFan: group.members.find((m) => m.id === fanId) ?? null,
        };
      })
      .sort(
        (a, b) =>
          b.points - a.points ||
          a.profile.username.localeCompare(b.profile.username),
      );
  });

export const groupsApiRouter = createTRPCRouter({
  getGroups,
  getGroup,
  createGroup,
  searchGroups,
  joinGroup,
  joinPosse,
  leaveGroup,
  getLeaderboard,
});
