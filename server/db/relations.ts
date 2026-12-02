/** How tables connect, for Drizzle's relational queries (`db.query`). */
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  groupsTable: {
    members: r.many.profilesTable({
      from: r.groupsTable.id.through(r.groupMembersTable.groupId),
      to: r.profilesTable.id.through(r.groupMembersTable.userId),
    }),
  },
  roundsTable: {
    group: r.one.groupsTable({
      from: r.roundsTable.groupId,
      to: r.groupsTable.id,
      optional: false,
    }),
    roundPrompts: r.many.roundPromptsTable({
      from: r.roundsTable.id,
      to: r.roundPromptsTable.roundId,
    }),
  },
  roundPromptsTable: {
    prompt: r.one.promptsTable({
      from: r.roundPromptsTable.promptId,
      to: r.promptsTable.id,
      optional: false,
    }),
    answers: r.many.answersTable({
      from: r.roundPromptsTable.id,
      to: r.answersTable.roundPromptId,
    }),
    votes: r.many.votesTable({
      from: r.roundPromptsTable.id,
      to: r.votesTable.roundPromptId,
    }),
  },
  answersTable: {
    // Optional: RLS hides profiles of people who left the group.
    author: r.one.profilesTable({
      from: r.answersTable.userId,
      to: r.profilesTable.id,
    }),
    votes: r.many.votesTable({
      from: r.answersTable.id,
      to: r.votesTable.answerId,
    }),
  },
}));
