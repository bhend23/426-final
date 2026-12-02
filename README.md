# Untitled

A daily fill-in-the-blank party game for friend groups, built with Next.js (App Router), Supabase, Drizzle ORM, tRPC and React Query.

## Getting started

Needs Node 24 and Docker.

```bash
npm install
npx supabase start            # local database, auth and storage
cp .env.example .env.local    # fill in from `npx supabase status`
npm run dev                   # http://localhost:3000
```

## Structure

| Path | What it is |
| --- | --- |
| `app/` | Routes. Each protected `page.tsx` checks sign-in, then renders a client `*-page.tsx` |
| `app/api/trpc/[trpc]/route.ts` | tRPC endpoint |
| `server/api/routers/` | tRPC procedures: `groups`, `rounds`, `profiles` |
| `server/api/scoring.ts` | Game rules as pure functions |
| `server/db/` | Drizzle schema, relations, and `withUser`, which applies RLS |
| `server/models/` | Zod input and output models |
| `supabase/migrations/` | Tables, RLS policies, triggers, functions (source of truth) |
| `utils/` | Supabase and tRPC clients |
| `proxy.ts` | Refreshes the Supabase session |

Protected procedures query through `ctx.db`, which runs as the signed-in user so RLS applies. The plain `db` export bypasses RLS.

Change the database with `npx supabase migration new <name>` and then `npx supabase migration up`. Do not use `drizzle-kit push`: it could remove policies and triggers.

## Checks

```bash
npm run lint && npm test && npm run db:test && npm run build
npm run dev:phase -- <group-id> voting   # jump a local round between phases
```
