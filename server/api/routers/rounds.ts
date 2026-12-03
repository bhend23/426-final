/** Daily rounds: prompts, answers, voting and results. */
import { TRPCError } from "@trpc/server";
import { sql } from "drizzle-orm";
import {
  DraftAnswer,
  DraftVote,
  GroupIdentity,
  PaginationParams,
  RoundIdentity,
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

function getPhase(round: { answerDeadline: Date; votingDeadline: Date }) {
  const now = new Date();
  if (now < round.answerDeadline) return "answering" as const;
  if (now < round.votingDeadline) return "voting" as const;
  return "revealed" as const;
}

/**
 * Today's round, created the first time a member asks for it. Null when nobody
 * opened the group before the answer deadline.
 */
const getTodaysRound = protectedProcedure
  .input(GroupIdentity)
  .output(Round.nullable())
  .query(async ({ ctx, input }) => {
    const [row] = await ctx.db.execute<{ id: string | null }>(
      sql`select get_or_create_round(${input.groupId}) as id`,
    );
    if (!row.id) return null;

    const mine = ctx.subject.id;
    const round = await ctx.db.query.roundsTable.findFirst({
      where: { id: row.id },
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
    if (!round) throw new TRPCError({ code: "NOT_FOUND" });

    return {
      ...round,
      phase: getPhase(round),
      serverNow: new Date(),
      prompts: round.roundPrompts.map((rp) => ({
        roundPromptId: rp.id,
        text: rp.prompt.text,
        myAnswer: rp.answers[0]?.text ?? null,
        myVoteAnswerId: rp.votes[0]?.answerId ?? null,
      })),
    };
  });

// The two inserts below are raw SQL because Drizzle lists every column, and
// users may only write these ones. RLS enforces deadlines and membership.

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
      where: { id: input.roundId, votingDeadline: { lte: new Date() } },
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

/** A group's revealed rounds, newest first. */
const getPastRounds = protectedProcedure
  .input(GroupIdentity.extend(PaginationParams.shape))
  .output(RoundSummary.array())
  .query(({ ctx, input }) =>
    ctx.db.query.roundsTable.findMany({
      where: {
        groupId: input.groupId,
        votingDeadline: { lte: new Date() },
      },
      orderBy: { roundDate: "desc" },
      offset: input.cursor,
      limit: PAGE_SIZE,
    }),
  );

export const roundsApiRouter = createTRPCRouter({
  getTodaysRound,
  submitAnswer,
  submitVote,
  getBallot,
  getResults,
  getPastRounds,
});
