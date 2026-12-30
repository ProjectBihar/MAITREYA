import { unstable_cache } from "next/cache";
import { authorPublicSlug } from "./author-url";
import { createPublicClient } from "./supabase/public";
import { isMissingColumn } from "./supabase/missing-column";
import { fetchPublishedTranslationCards } from "./translations";
import { pickLocalizedField, type Locale } from "./i18n";
import type { Article, StoryCard } from "./types";

const ARTICLE_SELECT = `
  id, title, subtitle, slug, published_at, author_id, category_id,
  cover_image_id, featured, editorial_order
`;

/** Ordered, human-curated collection for the homepage after the opening grid. */
async function fetchEditorPicksUncached(locale: Locale): Promise<StoryCard[]> {
  const supabase = createPublicClient();
  const { data: pickRows, error: picksError } = await supabase
    .from("home_editor_picks")
    .select("position, article_id")
    .order("position", { ascending: true });

  if (picksError) {
    if (picksError.code === "42P01" || picksError.code === "PGRST205") {
      return [];
    }
    throw picksError;
  }

  const orderedIds = (pickRows ?? []).map((row) => row.article_id as string);
  if (orderedIds.length < 3) return [];

  const { data: articleRows, error: articlesError } = await supabase
    .from("articles")
    .select(ARTICLE_SELECT)
    .eq("status", "published")
    .in("id", orderedIds);

  if (articlesError) throw articlesError;

  const rows = (articleRows ?? []) as unknown as Article[];
  const authorIds = Array.from(
    new Set(rows.map((row) => row.author_id).filter((id): id is string => Boolean(id)))
  );
  const categoryIds = Array.from(
    new Set(rows.map((row) => row.category_id).filter((id): id is string => Boolean(id)))
  );
  const coverIds = Array.from(
    new Set(rows.map((row) => row.cover_image_id).filter((id): id is string => Boolean(id)))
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
    fetchPublishedTranslationCards(supabase, orderedIds, locale),
  ]);

  const authors = new Map(
    ((authorsRes.data ?? []) as Array<{ id: string; name: string; slug?: string | null }>).map(
      (author) => [author.id, author]
    )
  );
  const categories = new Map(
    ((categoriesRes.data ?? []) as Array<Record<string, unknown>>).map((category) => [
      String(category.id),
      pickLocalizedField(category, "name", locale) ?? String(category.name),
    ])
  );
  const covers = new Map(
    ((coversRes.data ?? []) as Array<{ id: string; storage_path: string }>).map((media) => [
      media.id,
      supabase.storage.from("article-images").getPublicUrl(media.storage_path).data.publicUrl,
    ])
  );

  const byId = new Map<string, StoryCard>(
    rows.map((row) => {
      const author = row.author_id ? authors.get(row.author_id) : undefined;
      const translated = translationsMap.get(row.id);
      return [
        row.id,
        {
          id: row.id,
          title: translated?.title ?? row.title,
          subtitle: translated ? translated.summary : row.subtitle,
          slug: row.slug,
          published_at: row.published_at,
          coverImageUrl: row.cover_image_id ? (covers.get(row.cover_image_id) ?? null) : null,
          authorName: author?.name ?? "MAITREYA",
          authorSlug: author
            ? authorPublicSlug({ slug: author.slug, name: author.name })
            : undefined,
          categoryName: row.category_id ? (categories.get(row.category_id) ?? null) : null,
          featured: row.featured,
          editorialOrder: row.editorial_order,
          contentLocale: translated?.locale ?? "en",
          isFallbackEnglish: translated
            ? translated.isFallbackEnglish
            : locale !== "en",
        },
      ];
    })
  );

  return orderedIds
    .map((id) => byId.get(id))
    .filter((story): story is StoryCard => Boolean(story));
}

export function fetchEditorPicks(locale: Locale = "en"): Promise<StoryCard[]> {
  return unstable_cache(
    () => fetchEditorPicksUncached(locale),
    ["editor-picks", locale],
    {
      tags: ["editor-picks"],
      revalidate: 60,
    }
  )();
}
