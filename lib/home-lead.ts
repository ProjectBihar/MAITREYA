import { createPublicClient } from "./supabase/public";
import { isMissingColumn } from "./supabase/missing-column";
import { authorPublicSlug } from "./author-url";
import { makePublicUrl } from "./storage-url";
import { fetchPublishedTranslationCards } from "./translations";
import { pickLocalizedField, t, type Locale } from "./i18n";
import type { ArticleWithData, Author, Media } from "./types";

const LEAD_SELECT = `
  id,
  title,
  subtitle,
  slug,
  status,
  published_at,
  created_at,
  author_id,
  category_id,
  cover_image_id,
  featured,
  editorial_order
`;

type LeadRow = ArticleWithData;

export async function fetchLeadArticleRow(): Promise<LeadRow | null> {
  const supabase = createPublicClient();

  const { data: leadRow, error } = await supabase
    .from("articles")
    .select(LEAD_SELECT)
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (leadRow as LeadRow | null) ?? null;
}

export async function hydrateLeadArticle(
  leadRow: LeadRow,
  locale: Locale = "en"
): Promise<ArticleWithData> {
  const supabase = createPublicClient();
  const authorId = leadRow.author_id as string | null;
  const categoryId = leadRow.category_id as string | null;
  const coverImageId = leadRow.cover_image_id as string | null;

  const [{ data: author }, categoryRes, { data: coverImage }, translationsMap] =
    await Promise.all([
      authorId
        ? supabase
            .from("authors")
            .select("id, name, slug")
            .eq("id", authorId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      categoryId
        ? (async () => {
            const first = await supabase
              .from("categories")
              .select("id, name, name_mai, name_bho, name_mag")
              .eq("id", categoryId)
              .maybeSingle();
            if (isMissingColumn(first.error)) {
              return supabase
                .from("categories")
                .select("id, name")
                .eq("id", categoryId)
                .maybeSingle();
            }
            return first;
          })()
        : Promise.resolve({ data: null }),
      coverImageId
        ? supabase
            .from("media")
            .select("id, filename, storage_path, alt_text, caption, credit")
            .eq("id", coverImageId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      fetchPublishedTranslationCards(supabase, [leadRow.id], locale),
    ]);

  const typedAuthor = author as Author | null;
  const typedCategory = categoryRes.data as unknown as Record<string, unknown> | null;
  const typedCover = coverImage as Media | null;
  const translated = translationsMap.get(leadRow.id);

  const title = translated?.title ?? leadRow.title;
  const subtitle = translated ? translated.summary : leadRow.subtitle;

  return {
    ...leadRow,
    title,
    subtitle,
    authorName: typedAuthor?.name ?? "MAITREYA",
    authorSlug: typedAuthor
      ? authorPublicSlug({ slug: typedAuthor.slug, name: typedAuthor.name })
      : "maitreya",
    categoryName:
      pickLocalizedField(typedCategory, "name", locale) ??
      t(locale, "home.defaultSection"),
    coverImageUrl: makePublicUrl(supabase, typedCover?.storage_path ?? null),
    coverImageAlt: typedCover?.alt_text ?? title,
    translationLocale: translated?.locale ?? "en",
    requestedLocale: locale,
    isFallbackEnglish: translated
      ? translated.isFallbackEnglish
      : locale !== "en",
  };
}

export async function fetchLeadArticle(
  locale: Locale = "en"
): Promise<ArticleWithData | null> {
  const leadRow = await fetchLeadArticleRow();

  if (!leadRow) {
    return null;
  }

  return hydrateLeadArticle(leadRow, locale);
}
