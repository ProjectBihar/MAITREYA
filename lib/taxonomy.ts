import { unstable_cache } from "next/cache";
import { createPublicClient } from "./supabase/public";
import { isMissingColumn } from "./supabase/missing-column";
import { pickLocalizedField, type Locale } from "./i18n";

export type PublicSection = {
  id: string;
  name: string;
  slug: string;
};

async function loadSections(locale: Locale): Promise<PublicSection[]> {
  const supabase = createPublicClient();

  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name, name_mai, name_bho, name_mag, slug")
    .order("name");

  if (isMissingColumn(error)) {
    const retry = await supabase
      .from("categories")
      .select("id, name, slug")
      .order("name");
    if (retry.error) throw retry.error;
    return ((retry.data ?? []) as PublicSection[]).filter((s) => s.slug);
  }

  if (error) throw error;

  return ((categories ?? []) as Array<Record<string, unknown>>)
    .filter((section) => Boolean(section.slug))
    .map((section) => ({
      id: String(section.id),
      slug: String(section.slug),
      name: pickLocalizedField(section, "name", locale) ?? String(section.name),
    }));
}

/** Cached taxonomy for header, footer, and menu — cached separately per locale. */
export function getPublicSections(locale: Locale = "en"): Promise<PublicSection[]> {
  return unstable_cache(
    () => loadSections(locale),
    ["public-sections", locale],
    {
      tags: ["taxonomy"],
      revalidate: 60,
    }
  )();
}
