import { authorPublicSlug } from "./author-url";
import { createPublicClient } from "./supabase/public";
import { isMissingColumn } from "./supabase/missing-column";
import { makePublicUrl } from "./storage-url";
import { fetchPublishedTranslationCards } from "./translations";
import { pickLocalizedField, type Locale } from "./i18n";
import type { Author, Media, StoryCard } from "./types";

type RecommendationRow = {
  id: string;
  title: string;
  slug: string;
  cover_image_id: string | null;
  published_at: string | null;
  author_id: string | null;
  category_id: string | null;
};

const RECOMMENDATION_FIELDS = `
  id,
  title,
  slug,
  cover_image_id,
  published_at,
  author_id,
  category_id
`;

export async function fetchRelatedStories(
  article: {
    id: string;
    category_id: string | null;
  },
  locale: Locale = "en"
): Promise<StoryCard[]> {
  const supabase = createPublicClient();
  const collected = new Map<string, RecommendationRow>();

  if (article.category_id) {
    const { data: sameCategory } = await supabase
      .from("articles")
      .select(RECOMMENDATION_FIELDS)
      .eq("status", "published")
      .eq("category_id", article.category_id)
      .neq("id", article.id)
      .order("published_at", {
        ascending: false,
        nullsFirst: false,
      })
      .limit(3);

    ((sameCategory ?? []) as RecommendationRow[]).forEach((row) =>
      collected.set(row.id, row)
    );
  }

  if (collected.size < 3) {
    const excludeIds = Array.from(collected.keys());
    excludeIds.unshift(article.id);

    const { data: latestOthers } = await supabase
      .from("articles")
      .select(RECOMMENDATION_FIELDS)
      .eq("status", "published")
      .not("id", "in", `(${excludeIds.join(",")})`)
      .order("published_at", {
        ascending: false,
        nullsFirst: false,
      })
      .limit(3 - collected.size);

    ((latestOthers ?? []) as RecommendationRow[]).forEach((row) =>
      collected.set(row.id, row)
    );
  }

  const recommendations = Array.from(collected.values());
  const recIds = recommendations.map((item) => item.id);

  const recommendationMediaIds = Array.from(
    new Set(
      recommendations
        .map((item) => item.cover_image_id)
        .filter((id): id is string => Boolean(id))
    )
  );

  const recommendationAuthorIds = Array.from(
    new Set(
      recommendations
        .map((item) => item.author_id)
        .filter((id): id is string => Boolean(id))
    )
  );

  const recommendationCategoryIds = Array.from(
    new Set(
      recommendations
        .map((item) => item.category_id)
        .filter((id): id is string => Boolean(id))
    )
  );

  const [mediaRes, authorsRes, categoriesRes, translationsMap] = await Promise.all([
    recommendationMediaIds.length > 0
      ? supabase
          .from("media")
          .select("id, filename, storage_path, alt_text, caption, credit")
          .in("id", recommendationMediaIds)
      : Promise.resolve({ data: [] as Media[] }),
    recommendationAuthorIds.length > 0
      ? supabase
          .from("authors")
          .select("id, name, slug")
          .in("id", recommendationAuthorIds)
      : Promise.resolve({ data: [] as Author[] }),
    recommendationCategoryIds.length > 0
      ? (async () => {
          const first = await supabase
            .from("categories")
            .select("id, name, name_mai, name_bho, name_mag")
            .in("id", recommendationCategoryIds);
          if (isMissingColumn(first.error)) {
            return supabase
              .from("categories")
              .select("id, name")
              .in("id", recommendationCategoryIds);
          }
          return first;
        })()
      : Promise.resolve({ data: [] as Array<Record<string, unknown>> }),
    fetchPublishedTranslationCards(supabase, recIds, locale),
  ]);

  const recommendationMediaMap = new Map(
    ((mediaRes.data ?? []) as Media[]).map((media) => [media.id, media])
  );
  const recommendationAuthorMap = new Map(
    ((authorsRes.data ?? []) as Author[]).map((row) => [row.id, row])
  );
  const recommendationCategoryMap = new Map(
    ((categoriesRes.data ?? []) as Array<Record<string, unknown>>).map((row) => [
      String(row.id),
      pickLocalizedField(row, "name", locale) ?? String(row.name),
    ])
  );

  return recommendations.map((item) => {
    const media = item.cover_image_id
      ? recommendationMediaMap.get(item.cover_image_id)
      : undefined;
    const author = item.author_id
      ? recommendationAuthorMap.get(item.author_id)
      : undefined;
    const translated = translationsMap.get(item.id);

    return {
      id: item.id,
      title: translated?.title ?? item.title,
      slug: item.slug,
      subtitle: null,
      published_at: null,
      coverImageUrl: makePublicUrl(supabase, media?.storage_path ?? null),
      authorName: item.author_id ? (author?.name ?? "MAITREYA") : "MAITREYA",
      authorSlug: author
        ? authorPublicSlug({
            slug: author.slug,
            name: author.name,
          })
        : undefined,
      categoryName: item.category_id
        ? (recommendationCategoryMap.get(item.category_id) ?? null)
        : null,
      contentLocale: translated?.locale ?? "en",
      isFallbackEnglish: translated
        ? translated.isFallbackEnglish
        : locale !== "en",
    };
  });
}
