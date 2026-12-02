/**
 * Used only by `npm run db:studio`.
 *
 * Do NOT run `drizzle-kit push`. The SQL files in `supabase/migrations` are the
 * source of truth: they also define RLS policies, triggers and functions that
 * `schema.ts` does not describe, and a push could remove them.
 */
import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

export default defineConfig({
  dialect: "postgresql",
  schema: "./server/db/schema.ts",
  schemaFilter: ["public"],
  dbCredentials: { url: process.env.DATABASE_URL! },
});
