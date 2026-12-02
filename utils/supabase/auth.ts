/** Loads the signed-in user for protected pages, or redirects to /login. */
import { redirect } from "next/navigation";
import type { Subject } from "@/server/models/auth";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server";

export async function requireUser(): Promise<Subject> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) redirect("/login");
  return { id: data.claims.sub };
}
