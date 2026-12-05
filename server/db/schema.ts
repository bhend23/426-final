/**
 * Drizzle definitions of the tables, used for typed queries.
 * `supabase/migrations` is the source of truth; keep the two in sync.
 */
import {
  boolean,
  date,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { NEON_COLORS } from "@/server/models/inputs";

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

export const profilesTable = pgTable("profiles", {
  id: uuid("id").primaryKey(), // same id as auth.users
  username: text("username").notNull(),
  avatarUrl: text("avatar_url"), // painted avatar in the avatars bucket; null means a pixel person picked from the id
  createdAt: timestamptz("created_at").notNull().defaultNow(),
});

export const groupsTable = pgTable("groups", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  joinCode: text("join_code").unique(), // null when public
  isPublic: boolean("is_public").notNull().default(false),
  neonColor: text("neon_color", { enum: NEON_COLORS }).notNull().default("pink"),
  createdBy: uuid("created_by").references(() => profilesTable.id),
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
  spice: smallint("spice").notNull().default(1), // 1 mild, 2 rude, 3 filthy
  createdAt: timestamptz("created_at").notNull().defaultNow(),
});

export const roundsTable = pgTable("rounds", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id")
    .notNull()
    .references(() => groupsTable.id),
  roundDate: date("round_date", { mode: "string" }).notNull(), // day it started, Eastern time
  phase: text("phase", { enum: ["answering", "voting", "revealed"] })
    .notNull()
    .default("answering"),
  startedBy: uuid("started_by").references(() => profilesTable.id),
  createdAt: timestamptz("created_at").notNull().defaultNow(),
});

export const roundPromptsTable = pgTable("round_prompts", {
  id: uuid("id").primaryKey().defaultRandom(),
  roundId: uuid("round_id")
    .notNull()
    .references(() => roundsTable.id),
  promptId: uuid("prompt_id")
    .notNull()
    .references(() => promptsTable.id),
  position: integer("position").notNull(),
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
  roundPromptId: uuid("round_prompt_id")
    .notNull()
    .references(() => roundPromptsTable.id),
  answerId: uuid("answer_id")
    .notNull()
    .references(() => answersTable.id),
  createdAt: timestamptz("created_at").notNull().defaultNow(),
});
