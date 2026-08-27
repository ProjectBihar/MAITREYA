import type { SupabaseClient } from "@supabase/supabase-js";

export function makePublicUrl(
  supabase: SupabaseClient,
  storagePath: string | null
) {
  if (!storagePath) {
    return null;
  }

  const { data } = supabase.storage
    .from("article-images")
    .getPublicUrl(storagePath);

  return data.publicUrl;
}
