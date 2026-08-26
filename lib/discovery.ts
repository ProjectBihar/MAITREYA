import type { SupabaseClient } from "@supabase/supabase-js";

export type SitemapArticle = {
  slug: string;
  published_at: string | null;
};

export type SitemapTaxonomy = {
  slug: string;
};

/**
 * Bounded fetches for sitemap.xml and RSS (Phase 1 discovery).
 */
export async function fetchSitemapArticles(
  supabase: SupabaseClient,
  limit = 500
): Promise<SitemapArticle[]> {
  const { data } = await supabase
    .from("articles")
    .select("slug, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  return (data ?? []) as SitemapArticle[];
}

export async function fetchSitemapCategories(
  supabase: SupabaseClient
): Promise<SitemapTaxonomy[]> {
  const { data } = await supabase
    .from("categories")
    .select("slug")
    .order("name");

  return ((data ?? []) as Array<{ slug: string }>).filter((row) => row.slug);
}

export async function fetchSitemapAuthors(
  supabase: SupabaseClient
): Promise<SitemapTaxonomy[]> {
  const { data } = await supabase.from("authors").select("slug").order("name");

  return ((data ?? []) as Array<{ slug: string | null }>)
    .map((row) => row.slug)
    .filter((slug): slug is string => Boolean(slug))
    .map((slug) => ({ slug }));
}

export type RssArticle = {
  title: string;
  subtitle: string | null;
  slug: string;
  published_at: string | null;
  authorName: string;
};

export async function fetchRssArticles(
  supabase: SupabaseClient,
  limit = 50
): Promise<RssArticle[]> {
  const { data: articles } = await supabase
    .from("articles")
    .select("title, subtitle, slug, published_at, author_id")
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  const rows = (articles ?? []) as Array<{
    title: string;
    subtitle: string | null;
    slug: string;
    published_at: string | null;
    author_id: string | null;
  }>;

  const authorIds = Array.from(
    new Set(rows.map((r) => r.author_id).filter((id): id is string => Boolean(id)))
  );

  const { data: authors } = authorIds.length
    ? await supabase.from("authors").select("id, name").in("id", authorIds)
    : { data: [] };

  const authorNames = new Map(
    ((authors ?? []) as Array<{ id: string; name: string }>).map((a) => [
      a.id,
      a.name,
    ])
  );

  return rows.map((row) => ({
    title: row.title,
    subtitle: row.subtitle,
    slug: row.slug,
    published_at: row.published_at,
    authorName: row.author_id
      ? (authorNames.get(row.author_id) ?? "MAITREYA")
      : "MAITREYA",
  }));
}
