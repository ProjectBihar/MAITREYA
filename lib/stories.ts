import { unstable_cache } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveAuthorByPublicSlug } from "./authors";
import { authorPublicSlug } from "./author-url";
import { createPublicClient } from "./supabase/public";
import { isMissingColumn, isMissingSchema } from "./supabase/missing-column";
import { fetchPublishedTranslationCards } from "./translations";
import { pickLocalizedField, type Locale } from "./i18n";
import type { Article, StoryCard } from "./types";

type AppSupabase = SupabaseClient;

export type StoryQuery = {
  supabase: AppSupabase;
  page?: number;
  perPage?: number;
  categorySlug?: string;
  authorSlug?: string;
  search?: string;
  excludeArticleId?: string;
  excludeArticleIds?: string[];
  locale?: Locale;
};

export type StoryResult = {
  stories: StoryCard[];
  total: number;
  author:
    | {
        id: string;
        name: string;
        bio: string | null;
        short_bio?: string | null;
        bio_mai?: string | null;
        bio_bho?: string | null;
        bio_mag?: string | null;
        short_bio_mai?: string | null;
        short_bio_bho?: string | null;
        short_bio_mag?: string | null;
        avatar_url: string | null;
      }
    | null
    | undefined;
  category: { id: string; name: string } | null | undefined;
};

type StoryQueryParams = Omit<StoryQuery, "supabase">;

function sanitizeSearchTerm(term: string): string {
  return term
    .replace(/[,%().]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

async function searchTranslatedArticleIds(
  supabase: AppSupabase,
  safeTerm: string,
  locale: Locale
): Promise<{
  ids: string[];
  matchedLocales: Map<string, Locale>;
} | null> {
  const { data, error } = await supabase
    .from("article_translations")
    .select("article_id, locale, title, summary")
    .eq("status", "published")
    .or(
      `title.ilike.%${safeTerm}%,summary.ilike.%${safeTerm}%,search_text.ilike.%${safeTerm}%`
    )
    .limit(200);

  if (error) {
    if (isMissingSchema(error)) return null;
    throw error;
  }

  const rows = (data ?? []) as Array<{
    article_id: string;
    locale: Locale;
    title: string;
    summary: string | null;
  }>;

  const matchedLocales = new Map<string, Locale>();
  const activeMatches: string[] = [];
  const otherMatches: string[] = [];
  const seen = new Set<string>();

  const priority = (loc: Locale) =>
    loc === locale ? 0 : loc === "en" ? 1 : 2;
  const sorted = [...rows].sort((a, b) => priority(a.locale) - priority(b.locale));

  for (const row of sorted) {
    if (seen.has(row.article_id)) continue;
    seen.add(row.article_id);
    matchedLocales.set(row.article_id, row.locale);
    if (row.locale === locale) {
      activeMatches.push(row.article_id);
    } else {
      otherMatches.push(row.article_id);
    }
  }

  return {
    ids: [...activeMatches, ...otherMatches],
    matchedLocales,
  };
}

async function fetchStoryCardsUncached(
  params: StoryQueryParams
): Promise<StoryResult> {
  const supabase = createPublicClient();
  const {
    page = 1,
    perPage = 12,
    categorySlug,
    authorSlug,
    search,
    excludeArticleId,
    excludeArticleIds = [],
    locale = "en",
  } = params;

  const from = (page - 1) * perPage;
  const to = from + perPage - 1;

  let categoryId: string | null = null;
  let categoryInfo: StoryResult["category"] = null;

  let authorId: string | null = null;
  let authorInfo: StoryResult["author"] = null;

  if (categorySlug) {
    const first = await supabase
      .from("categories")
      .select("id, name, name_mai, name_bho, name_mag")
      .eq("slug", categorySlug)
      .single();

    let catRow: Record<string, unknown> | null = null;
    if (isMissingColumn(first.error)) {
      const retry = await supabase
        .from("categories")
        .select("id, name")
        .eq("slug", categorySlug)
        .single();
      catRow = (retry.data as unknown as Record<string, unknown> | null) ?? null;
    } else {
      catRow = (first.data as unknown as Record<string, unknown> | null) ?? null;
    }

    if (!catRow) {
      return { stories: [], total: 0, author: null, category: null };
    }

    categoryId = String(catRow.id);
    categoryInfo = {
      id: categoryId,
      name: pickLocalizedField(catRow, "name", locale) ?? String(catRow.name),
    };
  }

  if (authorSlug) {
    const match = await resolveAuthorByPublicSlug(supabase, authorSlug);

    if (!match) {
      return { stories: [], total: 0, author: null, category: null };
    }

    authorId = match.id;
    authorInfo = {
      id: match.id,
      name: match.name,
      bio: match.bio,
      short_bio: match.short_bio,
      bio_mai: match.bio_mai,
      bio_bho: match.bio_bho,
      bio_mag: match.bio_mag,
      short_bio_mai: match.short_bio_mai,
      short_bio_bho: match.short_bio_bho,
      short_bio_mag: match.short_bio_mag,
      avatar_url: match.avatar_url,
    };
  }

  const term = search?.trim();
  const safeTerm = term ? sanitizeSearchTerm(term) : "";
  let searchArticleIds: string[] | null = null;
  let searchFallbackOrder: string[] | null = null;

  if (safeTerm) {
    const translated = await searchTranslatedArticleIds(supabase, safeTerm, locale);
    if (translated !== null) {
      if (translated.ids.length === 0) {
        return {
          stories: [],
          total: 0,
          author: authorSlug ? authorInfo : null,
          category: categorySlug ? categoryInfo : null,
        };
      }
      searchArticleIds = translated.ids;
      searchFallbackOrder = translated.ids;
    }
  }

  let query = supabase
    .from("articles")
    .select(
      `
        id,
        title,
        subtitle,
        slug,
        published_at,
        author_id,
        category_id,
        cover_image_id,
        featured,
        editorial_order
      `,
      { count: "exact" }
    )
    .eq("status", "published");

  if (categoryId) query = query.eq("category_id", categoryId);
  if (authorId) query = query.eq("author_id", authorId);

  const excludedIds = Array.from(
    new Set(
      [excludeArticleId, ...excludeArticleIds].filter(
        (id): id is string => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)
      )
    )
  );

  const firstExcludedId = excludedIds[0];
  if (excludedIds.length === 1 && firstExcludedId) {
    query = query.neq("id", firstExcludedId);
  } else if (excludedIds.length > 1) {
    query = query.not("id", "in", `(${excludedIds.join(",")})`);
  }

  if (searchArticleIds) {
    query = query.in("id", searchArticleIds);
  } else if (safeTerm) {
    query = query.or(
      `title.ilike.%${safeTerm}%,subtitle.ilike.%${safeTerm}%`
    );
  }

  query = query
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  query = query.range(from, to);

  const { data, count, error } = await query;

  if (error) throw error;

  let rows = (data ?? []) as unknown as Article[];

  if (searchFallbackOrder && rows.length > 1) {
    const rank = new Map(searchFallbackOrder.map((id, i) => [id, i]));
    rows = [...rows].sort(
      (a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999)
    );
  }

  const articleIds = rows.map((r) => r.id);
  const authorIds = Array.from(
    new Set(rows.map((r) => r.author_id).filter((v): v is string => Boolean(v)))
  );
  const categoryIds = Array.from(
    new Set(rows.map((r) => r.category_id).filter((v): v is string => Boolean(v)))
  );
  const coverIds = Array.from(
    new Set(rows.map((r) => r.cover_image_id).filter((v): v is string => Boolean(v)))
  );

  const [authorsRes, categoriesRes, coversRes, translationsMap] = await Promise.all([
    authorIds.length
      ? supabase.from("authors").select("id, name, slug").in("id", authorIds)
      : Promise.resolve({ data: [] as unknown }),
    categoryIds.length
      ? (async () => {
          const first = await supabase
            .from("categories")
            .select("id, name, name_mai, name_bho, name_mag")
            .in("id", categoryIds);
          if (isMissingColumn(first.error)) {
            return supabase
              .from("categories")
              .select("id, name")
              .in("id", categoryIds);
          }
          return first;
        })()
      : Promise.resolve({ data: [] as unknown }),
    coverIds.length
      ? supabase.from("media").select("id, storage_path").in("id", coverIds)
      : Promise.resolve({ data: [] as unknown }),
    fetchPublishedTranslationCards(supabase, articleIds, locale),
  ]);

  const authorNames = new Map(
    (((authorsRes.data ?? []) as Array<{ id: string; name: string; slug?: string | null }>)).map(
      (a) => [a.id, a]
    )
  );

  const categoryNames = new Map(
    (((categoriesRes.data ?? []) as Array<Record<string, unknown>>)).map((c) => [
      String(c.id),
      pickLocalizedField(c, "name", locale) ?? String(c.name),
    ])
  );

  const coverUrls = new Map(
    (((coversRes.data ?? []) as Array<{ id: string; storage_path: string }>)).map(
      (m) => [
        m.id,
        supabase.storage.from("article-images").getPublicUrl(m.storage_path).data
          .publicUrl,
      ]
    )
  );

  const stories: StoryCard[] = rows.map((row) => {
    const author = row.author_id ? authorNames.get(row.author_id) : undefined;
    const translated = translationsMap.get(row.id);

    return {
      id: row.id,
      title: translated?.title ?? row.title,
      subtitle: translated ? translated.summary : row.subtitle,
      slug: row.slug,
      published_at: row.published_at,
      coverImageUrl: row.cover_image_id
        ? (coverUrls.get(row.cover_image_id) ?? null)
        : null,
      authorName: row.author_id
        ? (author?.name ?? "MAITREYA")
        : "MAITREYA",
      authorSlug: author
        ? authorPublicSlug({ slug: author.slug, name: author.name })
        : undefined,
      categoryName: row.category_id
        ? (categoryNames.get(row.category_id) ?? null)
        : null,
      featured: row.featured,
      editorialOrder: row.editorial_order,
      contentLocale: translated?.locale ?? "en",
      isFallbackEnglish: translated
        ? translated.isFallbackEnglish
        : locale !== "en",
    };
  });

  return {
    stories,
    total: count ?? stories.length,
    author: authorSlug ? authorInfo : null,
    category: categorySlug ? categoryInfo : null,
  };
}

function storyCardsCacheKey(params: StoryQueryParams): string {
  return JSON.stringify({
    locale: params.locale ?? "en",
    page: params.page ?? 1,
    perPage: params.perPage ?? 12,
    categorySlug: params.categorySlug ?? null,
    authorSlug: params.authorSlug ?? null,
    search: params.search ?? null,
    excludeArticleId: params.excludeArticleId ?? null,
    excludeArticleIds: [...(params.excludeArticleIds ?? [])].sort(),
  });
}

export async function fetchStoryCards(query: StoryQuery): Promise<StoryResult> {
  const { supabase: _supabase, ...params } = query;
  const cacheKey = storyCardsCacheKey(params);

  return unstable_cache(
    () => fetchStoryCardsUncached(params),
    ["story-cards", cacheKey],
    { tags: ["story-cards"], revalidate: 60 }
  )();
}

export function pagerFor(total: number, page: number, perPage: number) {
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return {
    totalPages,
    hasPrev: page > 1,
    hasNext: page < totalPages,
  };
}
