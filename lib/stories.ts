import { unstable_cache } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveAuthorByPublicSlug } from "./authors";
import { authorPublicSlug } from "./author-url";
import { createPublicClient } from "./supabase/public";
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
  editorialOrder?: boolean;
};

export type StoryResult = {
  stories: StoryCard[];
  total: number;
  author:
    | { id: string; name: string; bio: string | null; avatar_url: string | null }
    | null
    | undefined;
  category: { id: string; name: string } | null | undefined;
};

type StoryQueryParams = Omit<StoryQuery, "supabase">;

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
    editorialOrder = false,
  } = params;

  const from = (page - 1) * perPage;
  const to = from + perPage - 1;

  let categoryId: string | null = null;
  let categoryInfo: StoryResult["category"] = null;

  let authorId: string | null = null;
  let authorInfo: StoryResult["author"] = null;

  if (categorySlug) {
    const { data } = await supabase
      .from("categories")
      .select("id, name")
      .eq("slug", categorySlug)
      .single();

    if (!data) {
      return { stories: [], total: 0, author: null, category: null };
    }

    categoryId = data.id as string;
    categoryInfo = { id: categoryId, name: data.name as string };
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
      avatar_url: match.avatar_url,
    };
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

  if (editorialOrder) {
    query = query
      .order("featured", { ascending: false })
      .order("editorial_order", { ascending: true })
      .order("published_at", { ascending: false, nullsFirst: false });
  } else {
    query = query.order("published_at", {
      ascending: false,
      nullsFirst: false,
    });
  }

  query = query.range(from, to);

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

  const term = search?.trim();

  if (term) {
    const safeTerm = term
      .replace(/[,%().]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);

    if (safeTerm) {
      query = query.or(
        `title.ilike.%${safeTerm}%,subtitle.ilike.%${safeTerm}%`
      );
    }
  }

  const { data, count, error } = await query;

  if (error) throw error;

  const rows = (data ?? []) as unknown as Article[];

  const authorIds = Array.from(
    new Set(rows.map((r) => r.author_id).filter((v): v is string => Boolean(v)))
  );
  const categoryIds = Array.from(
    new Set(rows.map((r) => r.category_id).filter((v): v is string => Boolean(v)))
  );
  const coverIds = Array.from(
    new Set(rows.map((r) => r.cover_image_id).filter((v): v is string => Boolean(v)))
  );

  const [authorsRes, categoriesRes, coversRes] = await Promise.all([
    authorIds.length
      ? supabase.from("authors").select("id, name, slug").in("id", authorIds)
      : Promise.resolve({ data: [] as unknown }),
    categoryIds.length
      ? supabase.from("categories").select("id, name").in("id", categoryIds)
      : Promise.resolve({ data: [] as unknown }),
    coverIds.length
      ? supabase.from("media").select("id, storage_path").in("id", coverIds)
      : Promise.resolve({ data: [] as unknown }),
  ]);

  const authorNames = new Map(
    (((authorsRes.data ?? []) as Array<{ id: string; name: string; slug?: string | null }>)).map(
      (a) => [a.id, a]
    )
  );

  const categoryNames = new Map(
    (((categoriesRes.data ?? []) as Array<{ id: string; name: string }>)).map(
      (c) => [c.id, c.name]
    )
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

    return {
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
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
    page: params.page ?? 1,
    perPage: params.perPage ?? 12,
    categorySlug: params.categorySlug ?? null,
    authorSlug: params.authorSlug ?? null,
    search: params.search ?? null,
    excludeArticleId: params.excludeArticleId ?? null,
    excludeArticleIds: [...(params.excludeArticleIds ?? [])].sort(),
    editorialOrder: params.editorialOrder ?? false,
  });
}

/**
 * One hydrated story-card query used by archive / section / author /
 * search pages. Keeps public listing pages consistent and bounded.
 */
export async function fetchStoryCards(query: StoryQuery): Promise<StoryResult> {
  const { supabase: _supabase, ...params } = query;
  const cacheKey = storyCardsCacheKey(params);

  return unstable_cache(
    () => fetchStoryCardsUncached(params),
    ["story-cards", cacheKey],
    { tags: ["story-cards"], revalidate: 60 }
  )();
}

/** Simple windowed pager model shared by listing pages. */
export function pagerFor(total: number, page: number, perPage: number) {
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return {
    totalPages,
    hasPrev: page > 1,
    hasNext: page < totalPages,
  };
}
