import { unstable_cache } from "next/cache";
import { createPublicClient } from "./supabase/public";

export type PublicSection = {
  id: string;
  name: string;
  slug: string;
};

async function loadSections(): Promise<PublicSection[]> {
  const supabase = createPublicClient();

  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name, slug")
    .order("name");

  if (error) throw error;

  return ((categories ?? []) as PublicSection[]).filter((section) => section.slug);
}

/** Cached taxonomy for header, footer, and menu — one round-trip per ISR window. */
export function getPublicSections(): Promise<PublicSection[]> {
  return unstable_cache(loadSections, ["public-sections"], {
    tags: ["taxonomy"],
    revalidate: 60,
  })();
}
