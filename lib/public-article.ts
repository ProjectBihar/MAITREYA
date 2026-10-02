import { cache } from "react";
import { createPublicClient } from "./supabase/public";
import { isMissingColumn } from "./supabase/missing-column";
import type { Article } from "./types";

/*
 * Columns every public article surface needs.
 *
 * The social-card fields come from migration 0023. They are selected together
 * with the rest so the article page can build a versioned og:image URL, but
 * PostgREST rejects the whole select if a column is missing — so a read made
 * before that migration is applied falls back to the older column list rather
 * than taking the article page down with it.
 */
const BASE_SELECT = `
  id,
  title,
  subtitle,
  slug,
  content,
  status,
  published_at,
  meta_description,
  corrected_note,
  updated_at,
  format,
  author_id,
  category_id,
  cover_image_id
`;

const SOCIAL_SELECT = `
  og_title,
  og_description,
  og_updated_at
`;

export const getPublishedArticle = cache(async (slug: string) => {
  const supabase = createPublicClient();

  const { data, error } = await supabase
    .from("articles")
    .select(`${BASE_SELECT}, ${SOCIAL_SELECT}`)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (isMissingColumn(error)) {
    const retry = await supabase
      .from("articles")
      .select(BASE_SELECT)
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (retry.error) throw retry.error;
    if (!retry.data) return null;
    return retry.data as Article;
  }

  if (error) throw error;
  if (!data) return null;

  return data as Article;
});

export async function getPublishedArticleSlugs(limit = 500): Promise<string[]> {
  const supabase = createPublicClient();

  const { data, error } = await supabase
    .from("articles")
    .select("slug")
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  if (error) throw error;

  return ((data ?? []) as Array<{ slug: string }>)
    .map((row) => row.slug)
    .filter(Boolean);
}
