/**
 * Drizzle definitions of the tables, used for typed queries.
 * `supabase/migrations` is the source of truth; keep the two in sync.
 */
import {
  boolean,
  date,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

export const profilesTable = pgTable("profiles", {
  id: uuid("id").primaryKey(), // same id as auth.users
  username: text("username").notNull(),
  avatarUrl: text("avatar_url"), // path inside the avatars bucket
  createdAt: timestamptz("created_at").notNull().defaultNow(),
});

export const groupsTable = pgTable("groups", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  joinCode: text("join_code").notNull().unique(),
  timezone: text("timezone").notNull(),
  creatorId: uuid("creator_id").references(() => profilesTable.id),
  createdAt: timestamptz("created_at").notNull().defaultNow(),
});

export const groupMembersTable = pgTable(
  "group_members",
  {
    groupId: uuid("group_id")
      .notNull()
      .references(() => groupsTable.id),
    userId: uuid("user_id")
      .notNull()
      .references(() => profilesTable.id),
    joinedAt: timestamptz("joined_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.groupId, t.userId] })],
);

export const promptsTable = pgTable("prompts", {
  id: uuid("id").primaryKey().defaultRandom(),
  text: text("text").notNull().unique(),
  active: boolean("active").notNull().default(true),
});

export const roundsTable = pgTable("rounds", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id")
    .notNull()
    .references(() => groupsTable.id),
  date: date("date", { mode: "string" }).notNull(), // in the group's timezone
  answerDeadline: timestamptz("answer_deadline").notNull(),
  votingDeadline: timestamptz("voting_deadline").notNull(),
});

export const roundPromptsTable = pgTable("round_prompts", {
  id: uuid("id").primaryKey().defaultRandom(),
  roundId: uuid("round_id")
    .notNull()
    .references(() => roundsTable.id),
  promptId: uuid("prompt_id")
    .notNull()
    .references(() => promptsTable.id),
  position: smallint("position").notNull(),
});

export const answersTable = pgTable("answers", {
  id: uuid("id").primaryKey().defaultRandom(),
  roundPromptId: uuid("round_prompt_id")
    .notNull()
    .references(() => roundPromptsTable.id),
  userId: uuid("user_id")
    .notNull()
    .references(() => profilesTable.id),
  text: text("text").notNull(),
  createdAt: timestamptz("created_at").notNull().defaultNow(),
});

export const votesTable = pgTable("votes", {
  id: uuid("id").primaryKey().defaultRandom(),
  voterId: uuid("voter_id")
    .notNull()
    .references(() => profilesTable.id),
  roundPromptId: uuid("round_prompt_id").notNull(),
  answerId: uuid("answer_id")
    .notNull()
    .references(() => answersTable.id),
  createdAt: timestamptz("created_at").notNull().defaultNow(),
});
