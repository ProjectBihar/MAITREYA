import { cache } from "react";
import { createPublicClient } from "./supabase/public";
import { isMissingColumn } from "./supabase/missing-column";
import {
  extractTranslationCredit,
  fetchPublishedTranslation,
  parsePullQuotes,
} from "./translations";
import type { Locale } from "./i18n/config";
import type { Article } from "./types";

const BASE_SELECT = `
  id,
  title,
  subtitle,
  slug,
  content,
  status,
  published_at,
  meta_description,
  corrected_note,
  updated_at,
  format,
  author_id,
  category_id,
  cover_image_id
`;

const SOCIAL_SELECT = `
  og_title,
  og_description,
  og_updated_at
`;

export const getPublishedArticle = cache(
  async (slug: string, locale: Locale = "en"): Promise<Article | null> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("articles")
      .select(`${BASE_SELECT}, ${SOCIAL_SELECT}`)
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    let baseArticle: Article | null = null;

    if (isMissingColumn(error)) {
      const retry = await supabase
        .from("articles")
        .select(BASE_SELECT)
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();

      if (retry.error) throw retry.error;
      baseArticle = (retry.data as Article | null) ?? null;
    } else if (error) {
      throw error;
    } else {
      baseArticle = (data as Article | null) ?? null;
    }

    if (!baseArticle) return null;

    const resolved = await fetchPublishedTranslation(
      supabase,
      baseArticle.id,
      locale
    );

    if (!resolved) {
      // Pre-0024 fallback: treat the base row as English.
      return {
        ...baseArticle,
        translationLocale: "en",
        requestedLocale: locale,
        isFallbackEnglish: locale !== "en",
        pullQuotes: [],
        imageCaption: null,
        translationCredit: null,
      };
    }

    const tr = resolved.row;
    const isFallbackEnglish = resolved.isFallbackEnglish;

    return {
      ...baseArticle,
      title: tr.title.trim() || baseArticle.title,
      subtitle: tr.summary ?? baseArticle.subtitle,
      content: tr.body ?? baseArticle.content,
      meta_description: tr.meta_description ?? baseArticle.meta_description,
      corrected_note: tr.corrected_note ?? baseArticle.corrected_note,
      updated_at: tr.updated_at ?? baseArticle.updated_at,
      published_at: tr.published_at ?? baseArticle.published_at,
      og_title: tr.og_title ?? baseArticle.og_title,
      og_description: tr.og_description ?? baseArticle.og_description,
      og_updated_at: tr.og_updated_at ?? baseArticle.og_updated_at,
      translationLocale: resolved.resolvedLocale,
      requestedLocale: locale,
      isFallbackEnglish,
      pullQuotes: parsePullQuotes(tr.pull_quotes),
      imageCaption: tr.image_caption?.trim() || null,
      translationCredit: extractTranslationCredit(tr),
    };
  }
);

export async function getPublishedArticleSlugs(limit = 500): Promise<string[]> {
  const supabase = createPublicClient();

  const { data, error } = await supabase
    .from("articles")
    .select("slug")
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  if (error) throw error;

  return ((data ?? []) as Array<{ slug: string }>)
    .map((row) => row.slug)
    .filter(Boolean);
}
