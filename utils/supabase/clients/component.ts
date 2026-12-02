/** Supabase client for Client Components. Used for auth and storage only. */
import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseComponentClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
