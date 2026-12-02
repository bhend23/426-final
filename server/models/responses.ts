/** Zod models for tRPC outputs. Fields not listed here are stripped. */
import { z } from "zod";

export const Profile = z.object({
  id: z.string(),
  username: z.string(),
  avatarUrl: z.string().nullable(),
});

export const Group = z.object({
  id: z.string(),
  name: z.string(),
  joinCode: z.string(),
  timezone: z.string(),
});

export const GroupDetails = Group.extend({ members: Profile.array() });

export const RoundPhase = z.enum(["answering", "voting", "revealed"]);

/** A round as seen by one player: only their own answers and votes. */
export const Round = z.object({
  id: z.string(),
  groupId: z.string(),
  date: z.string(),
  phase: RoundPhase,
  answerDeadline: z.date(),
  votingDeadline: z.date(),
  prompts: z
    .object({
      roundPromptId: z.string(),
      text: z.string(),
      myAnswer: z.string().nullable(),
      myVoteAnswerId: z.string().nullable(),
    })
    .array(),
});

export const RoundSummary = z.object({ id: z.string(), date: z.string() });

/** Deliberately has no author. */
export const BallotAnswer = z.object({
  roundPromptId: z.string(),
  answerId: z.string(),
  text: z.string(),
  isMine: z.boolean(),
});

export const RoundResults = z.object({
  id: z.string(),
  groupId: z.string(),
  date: z.string(),
  mvps: Profile.array(),
  prompts: z
    .object({
      roundPromptId: z.string(),
      text: z.string(),
      answers: z
        .object({
          id: z.string(),
          text: z.string(),
          author: Profile.nullable(), // null for someone who left the group
          votes: z.number(),
          isWinner: z.boolean(),
        })
        .array(),
    })
    .array(),
});

export const LeaderboardRow = z.object({
  profile: Profile,
  points: z.number(),
  promptWins: z.number(),
  mvpDays: z.number(),
  streak: z.number(),
  biggestFan: Profile.nullable(),
});

export const ProfileStats = z.object({
  points: z.number(),
  promptWins: z.number(),
  streak: z.number(),
  bestAnswer: z
    .object({ text: z.string(), prompt: z.string(), votes: z.number() })
    .nullable(),
});

export const HistoryRound = z.object({
  id: z.string(),
  date: z.string(),
  groupName: z.string(),
  answers: z
    .object({
      id: z.string(),
      prompt: z.string(),
      text: z.string(),
      votes: z.number(),
    })
    .array(),
});
