/** The primary tRPC router. */
import { createTRPCRouter } from "./trpc";
import { groupsApiRouter } from "./routers/groups";
import { profilesApiRouter } from "./routers/profiles";
import { roundsApiRouter } from "./routers/rounds";

export const appRouter = createTRPCRouter({
  groups: groupsApiRouter,
  profiles: profilesApiRouter,
  rounds: roundsApiRouter,
});

export type AppRouter = typeof appRouter;
