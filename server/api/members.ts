import { eq } from "drizzle-orm";
import type { UserDb } from "@/server/db";
import { groupMembersTable } from "@/server/db/schema";

/** When each current member joined the group, by user id. */
export async function getJoinTimes(db: UserDb, groupId: string) {
  const members = await db
    .select()
    .from(groupMembersTable)
    .where(eq(groupMembersTable.groupId, groupId));
  return new Map(members.map((m) => [m.userId, m.joinedAt]));
}
