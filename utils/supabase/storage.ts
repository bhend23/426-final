/** Helpers for the public `avatars` bucket. */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Subject } from "@/server/models/auth";

/** Uploads to the user's own folder (enforced by RLS) and returns the path. */
export async function uploadAvatar(
  supabase: SupabaseClient,
  subject: Subject,
  file: File,
): Promise<string> {
  // A new name each time, so browsers never show a stale cached avatar.
  const { data, error } = await supabase.storage
    .from("avatars")
    .upload(`${subject.id}/${crypto.randomUUID()}`, file);
  if (error) throw error;
  return data.path;
}

export function getAvatarUrl(supabase: SupabaseClient, path: string): string {
  return supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
}
