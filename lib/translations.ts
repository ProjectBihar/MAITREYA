import type { SupabaseClient } from "@supabase/supabase-js";
import type { Locale } from "./i18n/config";
import type { ArticleTranslation, RightsStatus, TranslationCredit } from "./types";
import { isMissingSchema } from "./supabase/missing-column";

export const TRANSLATION_PUBLIC_SELECT = `
  id,
  article_id,
  locale,
  title,
  summary,
  body,
  pull_quotes,
  image_caption,
  meta_description,
  corrected_note,
  original_title,
  original_author,
  source_url,
  translator,
  rights_status,
  status,
  published_at,
  updated_at,
  og_title,
  og_description,
  og_updated_at
`;

export const TRANSLATION_CARD_SELECT = `
  id,
  article_id,
  locale,
  title,
  summary,
  status,
  published_at
`;

export function parsePullQuotes(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => item.length > 0);
}

export function extractTranslationCredit(
  row: Partial<ArticleTranslation> | null | undefined
): TranslationCredit | null {
  if (!row) return null;
  const originalTitle = row.original_title?.trim() || null;
  const originalAuthor = row.original_author?.trim() || null;
  const sourceUrl = row.source_url?.trim() || null;
  const translator = row.translator?.trim() || null;
  const rightsStatus: RightsStatus | null =
    row.rights_status === "public_domain" ||
    row.rights_status === "permission_received"
      ? row.rights_status
      : null;

  if (
    !originalTitle &&
    !originalAuthor &&
    !sourceUrl &&
    !translator &&
    !rightsStatus
  ) {
    return null;
  }

  return {
    originalTitle,
    originalAuthor,
    sourceUrl,
    translator,
    rightsStatus,
  };
}

export type ResolvedTranslation = {
  row: ArticleTranslation;
  resolvedLocale: Locale;
  isFallbackEnglish: boolean;
};

/**
 * Fetches a single published translation for an article, falling back to 'en'
 * if the requested non-English locale has no published translation row.
 */
export async function fetchPublishedTranslation(
  supabase: SupabaseClient,
  articleId: string,
  locale: Locale
): Promise<ResolvedTranslation | null> {
  const localesToFetch = locale === "en" ? ["en"] : [locale, "en"];

  const { data, error } = await supabase
    .from("article_translations")
    .select(TRANSLATION_PUBLIC_SELECT)
    .eq("article_id", articleId)
    .eq("status", "published")
    .in("locale", localesToFetch);

  if (error) {
    if (isMissingSchema(error)) return null;
    throw error;
  }

  const rows = (data ?? []) as unknown as ArticleTranslation[];
  const exact = rows.find((r) => r.locale === locale);
  if (exact) {
    return {
      row: exact,
      resolvedLocale: locale,
      isFallbackEnglish: false,
    };
  }

  const english = rows.find((r) => r.locale === "en");
  if (english) {
    return {
      row: english,
      resolvedLocale: "en",
      isFallbackEnglish: locale !== "en",
    };
  }

  return null;
}

/**
 * Batch-fetches published card-level translations (title, summary) for multiple
 * articles. Always prefers the requested locale, then English.
 */
export async function fetchPublishedTranslationCards(
  supabase: SupabaseClient,
  articleIds: string[],
  locale: Locale
): Promise<
  Map<
    string,
    {
      title: string;
      summary: string | null;
      locale: Locale;
      isFallbackEnglish: boolean;
    }
  >
> {
  const result = new Map<
    string,
    {
      title: string;
      summary: string | null;
      locale: Locale;
      isFallbackEnglish: boolean;
    }
  >();

  if (articleIds.length === 0) return result;

  const localesToFetch = locale === "en" ? ["en"] : [locale, "en"];

  const { data, error } = await supabase
    .from("article_translations")
    .select(TRANSLATION_CARD_SELECT)
    .in("article_id", articleIds)
    .eq("status", "published")
    .in("locale", localesToFetch);

  if (error) {
    if (isMissingSchema(error)) return result;
    throw error;
  }

  const rows = (data ?? []) as Array<{
    article_id: string;
    locale: Locale;
    title: string;
    summary: string | null;
  }>;

  const byArticle = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = byArticle.get(row.article_id) ?? [];
    list.push(row);
    byArticle.set(row.article_id, list);
  }

  for (const [articleId, list] of Array.from(byArticle.entries())) {
    const exact = list.find((r) => r.locale === locale);
    if (exact && exact.title.trim()) {
      result.set(articleId, {
        title: exact.title,
        summary: exact.summary,
        locale,
        isFallbackEnglish: false,
      });
      continue;
    }

    const english = list.find((r) => r.locale === "en");
    if (english && english.title.trim()) {
      result.set(articleId, {
        title: english.title,
        summary: english.summary,
        locale: "en",
        isFallbackEnglish: locale !== "en",
      });
    }
  }

  return result;
}
