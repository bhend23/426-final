/** Zod models that validate tRPC inputs. */
import { z } from "zod";

// z.guid accepts any UUID Postgres would.
export const ProfileIdentity = z.object({ profileId: z.guid() });
export const GroupIdentity = z.object({ groupId: z.guid() });
export const RoundIdentity = z.object({ roundId: z.guid() });

export const PaginationParams = z.object({
  cursor: z.number().int().min(0).default(0),
});

/** Must match the check constraint on profiles.username. */
export const Username = z
  .string()
  .trim()
  .regex(
    /^[A-Za-z0-9_]{3,24}$/,
    "Username must be 3–24 letters, numbers or underscores",
  );

const Email = z.string().trim().pipe(z.email("Enter a valid email"));

export const LoginForm = z.object({
  email: Email,
  password: z.string().min(1, "Enter your password"),
});

export const SignupForm = z.object({
  username: Username,
  email: Email,
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const DraftAvatar = z.object({ avatarPath: z.string().max(200).nullable() });

/** Must match the check constraint on groups.neon_color. */
export const NEON_COLORS = ["pink", "blue", "yellow", "green", "red"] as const;
export const NeonColor = z.enum(NEON_COLORS);
export type NeonColor = z.infer<typeof NeonColor>;

export const DraftGroup = z.object({
  name: z.string().trim().min(1, "Give your posse a name").max(50, "Keep the name to 50 characters"),
  isPublic: z.boolean(),
  neonColor: NeonColor,
});

export const JoinCode = z.object({
  code: z.string().trim().min(1, "Enter a join code").max(20),
});

export const GroupSearch = z.object({ query: z.string().trim().max(50) });

export const JoinPosse = GroupIdentity.extend({
  code: z.string().trim().max(20).optional(), // only private groups need it
});

export const DraftAnswer = z.object({
  roundPromptId: z.guid(),
  text: z.string().trim().min(1, "Write an answer").max(200),
});

export const DraftVote = z.object({
  roundPromptId: z.guid(),
  answerId: z.guid(),
});

/** Moves a round on from this phase, so a double click can't skip twice. */
export const SkipAhead = z.object({
  roundId: z.guid(),
  from: z.enum(["answering", "voting"]),
});

/** "latest" is the most recent finished round. */
export const LeaderboardPeriod = z.enum(["latest", "weekly", "all-time"]);
export type LeaderboardPeriod = z.infer<typeof LeaderboardPeriod>;
