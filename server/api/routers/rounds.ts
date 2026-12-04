/** Rounds: prompts, answers, voting and results. */
import { TRPCError } from "@trpc/server";
import { and, eq, sql } from "drizzle-orm";
import { groupMembersTable } from "@/server/db/schema";
import {
  DraftAnswer,
  DraftVote,
  GroupIdentity,
  PaginationParams,
  RoundIdentity,
  SkipAhead,
} from "@/server/models/inputs";
import {
  BallotAnswer,
  Round,
  RoundResults,
  RoundSummary,
} from "@/server/models/responses";
import { getJoinTimes } from "../members";
import { mvpId, scoreRound, winningAnswerId } from "../scoring";
import { createTRPCRouter, protectedProcedure } from "../trpc";

/** Number of past rounds to load per page. */
const PAGE_SIZE = 25;

/**
 * The group's latest round, finished or not, as seen by the caller. Null
 * before anyone has started one.
 */
const getCurrentRound = protectedProcedure
  .input(GroupIdentity)
  .output(Round.nullable())
  .query(async ({ ctx, input }) => {
    const mine = ctx.subject.id;
    const round = await ctx.db.query.roundsTable.findFirst({
      where: { groupId: input.groupId },
      orderBy: { createdAt: "desc" },
      with: {
        roundPrompts: {
          orderBy: { position: "asc" },
          with: {
            prompt: true,
            answers: { where: { userId: mine } },
            votes: { where: { voterId: mine } },
          },
        },
      },
    });
    if (!round) return null;

    const waitingOn = await ctx.db.execute<{
      id: string;
      username: string;
      avatar_url: string | null;
    }>(sql`select * from round_waiting_on(${round.id})`);
    const [starter] = round.startedBy
      ? await ctx.db
          .select({ userId: groupMembersTable.userId })
          .from(groupMembersTable)
          .where(
            and(
              eq(groupMembersTable.groupId, round.groupId),
              eq(groupMembersTable.userId, round.startedBy),
            ),
          )
      : [];

    return {
      ...round,
      waitingOn: waitingOn.map((p) => ({
        id: p.id,
        username: p.username,
        avatarUrl: p.avatar_url,
      })),
      canSkip: round.startedBy === mine || !starter,
      prompts: round.roundPrompts.map((rp) => ({
        roundPromptId: rp.id,
        text: rp.prompt.text,
        myAnswer: rp.answers[0]?.text ?? null,
        myVoteAnswerId: rp.votes[0]?.answerId ?? null,
      })),
    };
  });

/** Starts a round, or returns the one still being played. */
const startRound = protectedProcedure
  .input(GroupIdentity)
  .mutation(async ({ ctx, input }) => {
    const [row] = await ctx.db.execute<{ id: string }>(
      sql`select start_round(${input.groupId}) as id`,
    );
    return row.id;
  });

/** The starter moves the round on without the people it's waiting on. */
const skipAhead = protectedProcedure
  .input(SkipAhead)
  .mutation(async ({ ctx, input }) => {
    await ctx.db.execute(sql`select skip_ahead(${input.roundId}, ${input.from})`);
  });

// The two inserts below are raw SQL because Drizzle lists every column, and
// users may only write these ones. RLS and triggers enforce phases and membership.

const submitAnswer = protectedProcedure
  .input(DraftAnswer)
  .mutation(async ({ ctx, input }) => {
    await ctx.db.execute(
      sql`insert into answers (round_prompt_id, user_id, text)
          values (${input.roundPromptId}, ${ctx.subject.id}, ${input.text})`,
    );
  });

const submitVote = protectedProcedure
  .input(DraftVote)
  .mutation(async ({ ctx, input }) => {
    await ctx.db.execute(
      sql`insert into votes (voter_id, round_prompt_id, answer_id)
          values (${ctx.subject.id}, ${input.roundPromptId}, ${input.answerId})`,
    );
  });

/** Shuffled answers without authors. Empty unless voting is open. */
const getBallot = protectedProcedure
  .input(RoundIdentity)
  .output(BallotAnswer.array())
  .query(async ({ ctx, input }) => {
    const rows = await ctx.db.execute<{
      round_prompt_id: string;
      answer_id: string;
      answer_text: string;
      is_mine: boolean;
    }>(sql`select * from get_ballot(${input.roundId})`);
    return rows.map((row) => ({
      roundPromptId: row.round_prompt_id,
      answerId: row.answer_id,
      text: row.answer_text,
      isMine: row.is_mine,
    }));
  });

const getResults = protectedProcedure
  .input(RoundIdentity)
  .output(RoundResults)
  .query(async ({ ctx, input }) => {
    const round = await ctx.db.query.roundsTable.findFirst({
      where: { id: input.roundId, phase: "revealed" },
      with: {
        roundPrompts: {
          orderBy: { position: "asc" },
          with: {
            prompt: true,
            answers: { with: { author: true, votes: true } },
          },
        },
      },
    });
    if (!round) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "No results for this round yet",
      });
    }

    const mvp = mvpId(
      scoreRound(round.roundPrompts),
      await getJoinTimes(ctx.db, round.groupId),
    );
    const authors = new Map(
      round.roundPrompts.flatMap((rp) =>
        rp.answers.map((a) => [a.userId, a.author] as const),
      ),
    );
    return {
      ...round,
      mvp: (mvp && authors.get(mvp)) || null,
      prompts: round.roundPrompts.map((rp) => {
        const winnerId = winningAnswerId(rp.answers);
        return {
          roundPromptId: rp.id,
          text: rp.prompt.text,
          answers: rp.answers
            .map((a) => ({
              id: a.id,
              text: a.text,
              author: a.author ?? null,
              votes: a.votes.length,
              isWinner: a.id === winnerId,
            }))
            .sort((a, b) => b.votes - a.votes),
        };
      }),
    };
  });

/** A group's finished rounds, newest first. */
const getPastRounds = protectedProcedure
  .input(GroupIdentity.extend(PaginationParams.shape))
  .output(RoundSummary.array())
  .query(({ ctx, input }) =>
    ctx.db.query.roundsTable.findMany({
      where: {
        groupId: input.groupId,
        phase: "revealed",
      },
      orderBy: { createdAt: "desc" },
      offset: input.cursor,
      limit: PAGE_SIZE,
    }),
  );

export const roundsApiRouter = createTRPCRouter({
  getCurrentRound,
  startRound,
  skipAhead,
  submitAnswer,
  submitVote,
  getBallot,
  getResults,
  getPastRounds,
});
