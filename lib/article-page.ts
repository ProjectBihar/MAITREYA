import { cache } from "react";
import { createPublicClient } from "./supabase/public";
import { readingTimeMinutes } from "./content-model";
import { formatArticleLabel } from "./article-format";
import { getPublishedArticle } from "./public-article";
import { makePublicUrl } from "./storage-url";
import type { Author, Category, Media } from "./types";

export const getArticleIntroData = cache(async (slug: string) => {
  const article = await getPublishedArticle(slug);

  if (!article) {
    return null;
  }

  const supabase = createPublicClient();

  const [{ data: author }, { data: category }, { data: cover }] =
    await Promise.all([
      article.author_id
        ? supabase
            .from("authors")
            .select("id, name, bio, short_bio, avatar_url, slug")
            .eq("id", article.author_id)
            .single()
        : Promise.resolve({ data: null as Author | null }),
      article.category_id
        ? supabase
            .from("categories")
            .select("id, name, slug")
            .eq("id", article.category_id)
            .single()
        : Promise.resolve({ data: null as Category | null }),
      article.cover_image_id
        ? supabase
            .from("media")
            .select("id, filename, storage_path, alt_text, caption, credit")
            .eq("id", article.cover_image_id)
            .single()
        : Promise.resolve({ data: null as Media | null }),
    ]);

  const typedAuthor = (author ?? null) as Author | null;
  const typedCategory = (category ?? null) as Category | null;
  const typedCover = (cover ?? null) as Media | null;

  return {
    article,
    author: typedAuthor,
    category: typedCategory,
    cover: typedCover,
    coverImageUrl: makePublicUrl(supabase, typedCover?.storage_path ?? null),
    authorName: typedAuthor?.name ?? "MAITREYA",
    categoryName: typedCategory?.name ?? "Bihar’s Future",
    readMinutes: readingTimeMinutes(article.content),
    seoDescription:
      (article.meta_description?.trim() || article.subtitle) ?? undefined,
    correctionDate: article.updated_at
      ? new Date(article.updated_at).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : null,
    formatLabel: formatArticleLabel(article.format),
  };
});

export type ArticleIntroData = NonNullable<
  Awaited<ReturnType<typeof getArticleIntroData>>
>;
