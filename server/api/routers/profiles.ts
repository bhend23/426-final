/**
 * Profiles, stats and history. RLS limits these to groups the viewer shares
 * with the player, so someone else's totals leave out their other groups.
 */
import { TRPCError } from "@trpc/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, type UserDb } from "@/server/db";
import { profilesTable } from "@/server/db/schema";
import {
  DraftAvatar,
  PaginationParams,
  ProfileIdentity,
  Username,
} from "@/server/models/inputs";
import { HistoryRound, Profile, ProfileStats } from "@/server/models/responses";
import { currentStreak, scoreRound, todayIn } from "../scoring";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";

/** Number of history rounds to load per page. */
const PAGE_SIZE = 25;

async function findProfile(userDb: UserDb, id: string) {
  const profile = await userDb.query.profilesTable.findFirst({ where: { id } });
  if (!profile) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Profile not found" });
  }
  return profile;
}

const getProfile = protectedProcedure
  .input(ProfileIdentity)
  .output(Profile)
  .query(({ ctx, input }) => findProfile(ctx.db, input.profileId));

const getAuthedUserProfile = protectedProcedure
  .output(Profile)
  .query(({ ctx }) => findProfile(ctx.db, ctx.subject.id));

/** Public because the sign-up form needs it. Profiles come from a DB trigger. */
const isUsernameAvailable = publicProcedure
  .input(z.object({ username: Username }))
  .output(z.boolean())
  .query(async ({ input }) => {
    const [row] = await db.execute<{ available: boolean }>(
      sql`select username_available(${input.username}) as available`,
    );
    return row.available;
  });

const updateAvatar = protectedProcedure
  .input(DraftAvatar)
  .mutation(async ({ ctx, input }) => {
    const { avatarPath } = input;
    if (avatarPath && !avatarPath.startsWith(`${ctx.subject.id}/`)) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid avatar" });
    }
    await ctx.db
      .update(profilesTable)
      .set({ avatarUrl: avatarPath })
      .where(eq(profilesTable.id, ctx.subject.id));
  });

const getStats = protectedProcedure
  .input(ProfileIdentity)
  .output(ProfileStats)
  .query(async ({ ctx, input }) => {
    const { profileId } = input;
    await findProfile(ctx.db, profileId);
    const rounds = await ctx.db.query.roundsTable.findMany({
      where: { roundPrompts: { answers: { userId: profileId } } },
      with: {
        group: true,
        roundPrompts: {
          with: { prompt: true, answers: { with: { votes: true } } },
        },
      },
    });

    // Points count revealed rounds; a player's own streak also counts today's.
    const now = new Date();
    const revealed = rounds.filter((round) => round.votingDeadline <= now);
    let points = 0;
    let promptWins = 0;
    let bestAnswer: z.infer<typeof ProfileStats>["bestAnswer"] = null;
    for (const round of revealed) {
      const score = scoreRound(round.roundPrompts).scores.get(profileId);
      points += score?.points ?? 0;
      promptWins += score?.promptWins ?? 0;
      for (const rp of round.roundPrompts) {
        const answer = rp.answers.find((a) => a.userId === profileId);
        const votes = answer?.votes.length ?? 0;
        if (answer && votes > (bestAnswer?.votes ?? 0)) {
          bestAnswer = { text: answer.text, prompt: rp.prompt.text, votes };
        }
      }
    }
    const today = rounds
      .map((round) => todayIn(round.group.timezone, now))
      .reduce((a, b) => (a > b ? a : b), "");
    const streak = today
      ? currentStreak(
          rounds.map((round) => round.date),
          today,
        )
      : 0;
    return { points, promptWins, streak, bestAnswer };
  });

/** Revealed rounds the player answered in, newest first. */
const getHistory = protectedProcedure
  .input(ProfileIdentity.extend(PaginationParams.shape))
  .output(HistoryRound.array())
  .query(async ({ ctx, input }) => {
    const { profileId, cursor } = input;
    const rounds = await ctx.db.query.roundsTable.findMany({
      where: {
        votingDeadline: { lte: new Date() },
        roundPrompts: { answers: { userId: profileId } },
      },
      orderBy: { date: "desc", id: "asc" },
      offset: cursor,
      limit: PAGE_SIZE,
      with: {
        group: true,
        roundPrompts: {
          orderBy: { position: "asc" },
          with: {
            prompt: true,
            answers: { where: { userId: profileId }, with: { votes: true } },
          },
        },
      },
    });
    return rounds.map((round) => ({
      id: round.id,
      date: round.date,
      groupName: round.group.name,
      answers: round.roundPrompts.flatMap((rp) =>
        rp.answers.map((a) => ({
          id: a.id,
          prompt: rp.prompt.text,
          text: a.text,
          votes: a.votes.length,
        })),
      ),
    }));
  });

export const profilesApiRouter = createTRPCRouter({
  getProfile,
  getAuthedUserProfile,
  isUsernameAvailable,
  updateAvatar,
  getStats,
  getHistory,
});
