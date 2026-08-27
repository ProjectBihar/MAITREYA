import { cache } from "react";
import { createPublicClient } from "./supabase/public";
import type { Article } from "./types";

const ARTICLE_SELECT = `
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

export const getPublishedArticle = cache(async (slug: string) => {
  const supabase = createPublicClient();

  const { data, error } = await supabase
    .from("articles")
    .select(ARTICLE_SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .single();

  if (error || !data) {
    return null;
  }

  return data as Article;
});

export async function getPublishedArticleSlugs(limit = 500): Promise<string[]> {
  const supabase = createPublicClient();

  const { data } = await supabase
    .from("articles")
    .select("slug")
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  return ((data ?? []) as Array<{ slug: string }>)
    .map((row) => row.slug)
    .filter(Boolean);
}
