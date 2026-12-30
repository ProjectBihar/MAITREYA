import { cache } from "react";
import { createPublicClient } from "./supabase/public";
import { isMissingColumn } from "./supabase/missing-column";
import { readingTimeMinutes } from "./content-model";
import {
  formatArticleFormatLocalized,
  formatDate,
  pickLocalizedField,
  t,
  type Locale,
} from "./i18n";
import { getPublishedArticle } from "./public-article";
import { makePublicUrl } from "./storage-url";
import { getAuthorById } from "./authors";
import type { Category, Media } from "./types";

export const getArticleIntroData = cache(
  async (slug: string, locale: Locale = "en") => {
    const article = await getPublishedArticle(slug, locale);

    if (!article) {
      return null;
    }

    const supabase = createPublicClient();
    const effectiveLocale: Locale = article.translationLocale ?? locale;

    const [author, categoryRes, coverRes] = await Promise.all([
      article.author_id
        ? getAuthorById(supabase, article.author_id)
        : Promise.resolve(null),
      article.category_id
        ? (async () => {
            const first = await supabase
              .from("categories")
              .select("id, name, name_mai, name_bho, name_mag, slug")
              .eq("id", article.category_id)
              .single();
            if (isMissingColumn(first.error)) {
              return supabase
                .from("categories")
                .select("id, name, slug")
                .eq("id", article.category_id)
                .single();
            }
            return first;
          })()
        : Promise.resolve({ data: null as Category | null }),
      article.cover_image_id
        ? supabase
            .from("media")
            .select("id, filename, storage_path, alt_text, caption, credit")
            .eq("id", article.cover_image_id)
            .single()
        : Promise.resolve({ data: null as Media | null }),
    ]);

    const typedCategory = (categoryRes.data ?? null) as unknown as Record<
      string,
      unknown
    > | null;
    const typedCover = (coverRes.data ?? null) as Media | null;

    const categoryName =
      pickLocalizedField(typedCategory, "name", locale) ??
      t(locale, "home.defaultSection");

    const localizedCaption =
      article.imageCaption?.trim() || typedCover?.caption || "";

    return {
      article,
      author,
      category: typedCategory as unknown as Category | null,
      cover: typedCover,
      coverCaption: localizedCaption || null,
      coverImageUrl: makePublicUrl(supabase, typedCover?.storage_path ?? null),
      authorName: author?.name ?? "MAITREYA",
      categoryName,
      readMinutes: readingTimeMinutes(article.content),
      seoDescription:
        (article.meta_description?.trim() || article.subtitle) ?? undefined,
      publishedDateLabel: article.published_at
        ? formatDate(article.published_at, locale, "long")
        : null,
      correctionDate: article.updated_at
        ? formatDate(article.updated_at, locale, "long")
        : null,
      formatLabel: formatArticleFormatLocalized(article.format, locale),
      contentLocale: effectiveLocale,
      isFallbackEnglish: Boolean(article.isFallbackEnglish),
      pullQuotes: article.pullQuotes ?? [],
      translationCredit: article.translationCredit ?? null,
    };
  }
);

export type ArticleIntroData = NonNullable<
  Awaited<ReturnType<typeof getArticleIntroData>>
>;
