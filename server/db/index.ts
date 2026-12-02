/** The Drizzle client, and the helper that makes it respect RLS. */
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type { Subject } from "@/server/models/auth";
import { relations } from "./relations";

// Reuse one pool across hot reloads in development.
const globalForDb = globalThis as { pgClient?: ReturnType<typeof postgres> };

// Supabase's transaction pooler does not support prepared statements.
const client = (globalForDb.pgClient ??= postgres(process.env.DATABASE_URL!, {
  prepare: false,
  max: 5,
}));

/** Connects as `postgres`, which BYPASSES RLS. Prefer `ctx.db` in procedures. */
export const db = drizzle({ client, relations });

export type UserDb = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Runs `fn` in a transaction as the given user, so RLS policies apply. */
export function withUser<T>(
  subject: Subject,
  fn: (tx: UserDb) => Promise<T>,
): Promise<T> {
  const claims = JSON.stringify({ sub: subject.id, role: "authenticated" });
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select set_config('request.jwt.claims', ${claims}, true)`,
    );
    await tx.execute(sql`set local role authenticated`);
    return fn(tx);
  });
}
