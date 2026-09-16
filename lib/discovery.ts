import type { SupabaseClient } from "@supabase/supabase-js";
import { authorPublicSlug } from "./author-url";

export type SitemapArticle = {
  slug: string;
  published_at: string | null;
  updated_at: string | null;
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
  const { data, error } = await supabase
    .from("articles")
    .select("slug, published_at, updated_at")
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  if (error) throw error;

  return (data ?? []) as SitemapArticle[];
}

export async function fetchSitemapCategories(
  supabase: SupabaseClient
): Promise<SitemapTaxonomy[]> {
  const { data: articles, error: articleError } = await supabase
    .from("articles")
    .select("category_id")
    .eq("status", "published")
    .not("category_id", "is", null)
    .limit(500);

  if (articleError) throw articleError;

  const ids = Array.from(
    new Set(
      ((articles ?? []) as Array<{ category_id: string | null }>)
        .map((row) => row.category_id)
        .filter((id): id is string => Boolean(id))
    )
  );

  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("categories")
    .select("slug")
    .in("id", ids)
    .order("name");

  if (error) throw error;

  return ((data ?? []) as Array<{ slug: string }>).filter((row) => row.slug);
}

export async function fetchSitemapAuthors(
  supabase: SupabaseClient
): Promise<SitemapTaxonomy[]> {
  const { data: articles, error: articleError } = await supabase
    .from("articles")
    .select("author_id")
    .eq("status", "published")
    .not("author_id", "is", null)
    .limit(500);

  if (articleError) throw articleError;

  const ids = Array.from(
    new Set(
      ((articles ?? []) as Array<{ author_id: string | null }>)
        .map((row) => row.author_id)
        .filter((id): id is string => Boolean(id))
    )
  );

  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("authors")
    .select("slug, name")
    .in("id", ids)
    .order("name");

  if (error) throw error;

  return ((data ?? []) as Array<{ slug: string | null; name: string }>)
    .map((author) => ({ slug: authorPublicSlug(author) }))
    .filter((author) => Boolean(author.slug));
}

export type RssArticle = {
  title: string;
  subtitle: string | null;
  slug: string;
  published_at: string | null;
  created_at: string;
  authorName: string;
  categoryName: string | null;
};

export async function fetchRssArticles(
  supabase: SupabaseClient,
  limit = 50
): Promise<RssArticle[]> {
  const { data: articles, error: articleError } = await supabase
    .from("articles")
    .select("title, subtitle, slug, published_at, created_at, author_id, category_id")
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  if (articleError) throw articleError;

  const rows = (articles ?? []) as Array<{
    title: string;
    subtitle: string | null;
    slug: string;
    published_at: string | null;
    created_at: string;
    author_id: string | null;
    category_id: string | null;
  }>;

  const authorIds = Array.from(
    new Set(rows.map((r) => r.author_id).filter((id): id is string => Boolean(id)))
  );
  const categoryIds = Array.from(
    new Set(rows.map((r) => r.category_id).filter((id): id is string => Boolean(id)))
  );

  const [
    { data: authors, error: authorError },
    { data: categories, error: categoryError },
  ] = await Promise.all([
    authorIds.length
      ? supabase.from("authors").select("id, name").in("id", authorIds)
      : Promise.resolve({ data: [], error: null }),
    categoryIds.length
      ? supabase.from("categories").select("id, name").in("id", categoryIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (authorError) throw authorError;
  if (categoryError) throw categoryError;

  const authorNames = new Map(
    ((authors ?? []) as Array<{ id: string; name: string }>).map((a) => [
      a.id,
      a.name,
    ])
  );
  const categoryNames = new Map(
    ((categories ?? []) as Array<{ id: string; name: string }>).map((category) => [
      category.id,
      category.name,
    ])
  );

  return rows.map((row) => ({
    title: row.title,
    subtitle: row.subtitle,
    slug: row.slug,
    published_at: row.published_at,
    created_at: row.created_at,
    authorName: row.author_id
      ? (authorNames.get(row.author_id) ?? "MAITREYA")
      : "MAITREYA",
    categoryName: row.category_id
      ? categoryNames.get(row.category_id) ?? null
      : null,
  }));
}
