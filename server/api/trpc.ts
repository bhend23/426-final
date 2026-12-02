/**
 * tRPC setup.
 * - publicProcedure: no sign-in needed.
 * - protectedProcedure: requires sign-in, and provides `ctx.subject` plus
 *   `ctx.db`, a transaction in which RLS applies as that user.
 */
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { z, ZodError } from "zod";
import { withUser } from "@/server/db";
import type { Subject } from "@/server/models/auth";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server";

export const createTRPCContext = async (): Promise<{
  subject: Subject | null;
}> => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  return { subject: data ? { id: data.claims.sub } : null };
};

const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    const zodError =
      error.code === "BAD_REQUEST" && error.cause instanceof ZodError
        ? error.cause
        : null;
    return {
      ...shape,
      message: zodError
        ? zodError.issues[0].message
        : // Database errors contain SQL and parameters; never send them out.
          error.code === "INTERNAL_SERVER_ERROR"
          ? "Something went wrong"
          : shape.message,
      data: { ...shape.data, zodError: zodError && z.flattenError(zodError) },
    };
  },
});

export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;

/** Turns expected Postgres errors into tRPC errors with safe messages. */
function fromDatabaseError(error: TRPCError): TRPCError {
  let cause: unknown = error;
  while (cause instanceof Error && !/^[0-9A-Z]{5}$/.test(pgCode(cause))) {
    cause = cause.cause;
  }
  if (!(cause instanceof Error)) return error;
  switch (pgCode(cause)) {
    case "P0001": // raised by our own SQL functions, safe to show
      return new TRPCError({ code: "BAD_REQUEST", message: cause.message });
    case "23505": // unique
      return new TRPCError({ code: "CONFLICT", message: "Already submitted" });
    case "23503": // foreign key
    case "23514": // check
      return new TRPCError({ code: "BAD_REQUEST", message: "Invalid input" });
    case "42501": // RLS
      return new TRPCError({
        code: "FORBIDDEN",
        message: "That isn't allowed right now",
      });
    default:
      return error;
  }
}

function pgCode(error: Error): string {
  return "code" in error && typeof error.code === "string" ? error.code : "";
}

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  const { subject } = ctx;
  if (!subject) throw new TRPCError({ code: "UNAUTHORIZED" });
  try {
    return await withUser(subject, async (db) => {
      const result = await next({ ctx: { subject, db } });
      // tRPC returns errors instead of throwing; throw so we roll back.
      if (!result.ok) throw result.error;
      return result;
    });
  } catch (error) {
    throw error instanceof TRPCError ? fromDatabaseError(error) : error;
  }
});
