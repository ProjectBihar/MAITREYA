"use client";

import { useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { wordCount, type ArticleContent } from "../../../lib/content-model";
import { LOCALES, LOCALE_META, type Locale } from "../../../lib/i18n/config";
import type { ArticleTranslation, RightsStatus } from "../../../lib/types";
import { parsePullQuotes } from "../../../lib/translations";
import { isMissingSchema } from "../../../lib/supabase/missing-column";
import { revalidateArticle } from "../../../lib/revalidate-client";
import { toast } from "./Toasts";

export type TranslationDraft = {
  locale: Locale;
  title: string;
  summary: string;
  body: unknown;
  pullQuotes: string[];
  imageCaption: string;
  metaDescription: string;
  correctedNote: string;
  originalTitle: string;
  originalAuthor: string;
  sourceUrl: string;
  translator: string;
  rightsStatus: "" | RightsStatus;
  status: "draft" | "published";
  publishedAt: string | null;
  dirty: boolean;
  saved: boolean;
};

export function emptyTranslationDraft(locale: Locale): TranslationDraft {
  return {
    locale,
    title: "",
    summary: "",
    body: { type: "doc", content: [{ type: "paragraph" }] },
    pullQuotes: [],
    imageCaption: "",
    metaDescription: "",
    correctedNote: "",
    originalTitle: "",
    originalAuthor: "",
    sourceUrl: "",
    translator: "",
    rightsStatus: "",
    status: "draft",
    publishedAt: null,
    dirty: false,
    saved: false,
  };
}

export function buildInitialTranslationDrafts(
  rows: ArticleTranslation[] | undefined
): Record<Locale, TranslationDraft> {
  const byLocale = new Map<Locale, ArticleTranslation>();
  for (const row of rows ?? []) {
    byLocale.set(row.locale, row);
  }

  const out = {} as Record<Locale, TranslationDraft>;
  for (const locale of LOCALES) {
    const row = byLocale.get(locale);
    if (!row) {
      out[locale] = emptyTranslationDraft(locale);
      continue;
    }

    out[locale] = {
      locale,
      title: row.title ?? "",
      summary: row.summary ?? "",
      body: row.body ?? { type: "doc", content: [{ type: "paragraph" }] },
      pullQuotes: parsePullQuotes(row.pull_quotes),
      imageCaption: row.image_caption ?? "",
      metaDescription: row.meta_description ?? "",
      correctedNote: row.corrected_note ?? "",
      originalTitle: row.original_title ?? "",
      originalAuthor: row.original_author ?? "",
      sourceUrl: row.source_url ?? "",
      translator: row.translator ?? "",
      rightsStatus:
        row.rights_status === "public_domain" ||
        row.rights_status === "permission_received"
          ? row.rights_status
          : "",
      status: row.status === "published" ? "published" : "draft",
      publishedAt: row.published_at ?? null,
      dirty: false,
      saved: true,
    };
  }

  return out;
}

export function isDraftFilled(draft: TranslationDraft): boolean {
  return (
    draft.title.trim().length > 0 &&
    Boolean(draft.body) &&
    wordCount(draft.body as ArticleContent) > 0
  );
}

export function useArticleTranslations({
  supabase,
  articleId,
  articleSlug,
  initialRows,
}: {
  supabase: SupabaseClient;
  articleId?: string;
  articleSlug?: string;
  initialRows?: ArticleTranslation[];
}) {
  const [drafts, setDrafts] = useState<Record<Locale, TranslationDraft>>(() =>
    buildInitialTranslationDrafts(initialRows)
  );
  const draftsRef = useRef(drafts);
  draftsRef.current = drafts;
  const [busyLocale, setBusyLocale] = useState<Locale | "all" | null>(null);

  function updateField<K extends keyof TranslationDraft>(
    locale: Locale,
    field: K,
    value: TranslationDraft[K]
  ) {
    setDrafts((prev) => ({
      ...prev,
      [locale]: {
        ...prev[locale],
        [field]: value,
        dirty: true,
      },
    }));
  }

  async function saveTranslation(
    locale: Locale,
    requestedStatus: "draft" | "published",
    override?: Partial<TranslationDraft>,
    options?: {
      articleIdOverride?: string;
      articleSlugOverride?: string;
      silent?: boolean;
      quietSuccess?: boolean;
      manageBusy?: boolean;
      publishedAtOverride?: string | null;
    }
  ): Promise<boolean> {
    const targetArticleId = options?.articleIdOverride ?? articleId;
    const targetSlug = options?.articleSlugOverride ?? articleSlug;
    const silent = Boolean(options?.silent);
    const quietSuccess = Boolean(options?.quietSuccess);
    const manageBusy = options?.manageBusy ?? true;

    if (!targetArticleId) {
      if (!silent) {
        toast("Save the article first to enable language versions.", "error");
      }
      return false;
    }

    const current: TranslationDraft = { ...draftsRef.current[locale], ...override };
    const cleanTitle = current.title.trim();

    if (requestedStatus === "published") {
      if (!cleanTitle) {
        if (!silent) {
          toast(`Enter a headline for ${LOCALE_META[locale].englishName} before publishing.`, "error");
        }
        return false;
      }
      if (!current.body || wordCount(current.body as ArticleContent) === 0) {
        if (!silent) {
          toast(`Add body text for ${LOCALE_META[locale].englishName} before publishing.`, "error");
        }
        return false;
      }
    }

    if (
      requestedStatus === "draft" &&
      !cleanTitle &&
      (!current.body || wordCount(current.body as ArticleContent) === 0) &&
      !current.saved
    ) {
      if (!silent) {
        toast(`Nothing to save for ${LOCALE_META[locale].englishName} yet.`, "info");
      }
      return false;
    }

    const cleanSource = current.sourceUrl.trim();
    if (cleanSource && !/^https?:\/\//i.test(cleanSource)) {
      if (!silent) {
        toast("Source link must start with http:// or https://", "error");
      }
      return false;
    }

    const cleanQuotes = current.pullQuotes
      .map((q) => q.trim())
      .filter((q) => q.length > 0);

    const nextPublishedAt =
      requestedStatus === "published"
        ? (options?.publishedAtOverride ?? current.publishedAt ?? new Date().toISOString())
        : current.publishedAt;

    if (manageBusy) setBusyLocale(locale);
    try {
      const payload: Record<string, unknown> = {
        article_id: targetArticleId,
        locale,
        title: cleanTitle,
        summary: current.summary.trim() || null,
        body: current.body,
        pull_quotes: cleanQuotes,
        image_caption: current.imageCaption.trim() || null,
        meta_description: current.metaDescription.trim() || null,
        corrected_note: current.correctedNote.trim() || null,
        original_title: current.originalTitle.trim() || null,
        original_author: current.originalAuthor.trim() || null,
        source_url: cleanSource || null,
        translator: current.translator.trim() || null,
        rights_status: current.rightsStatus || null,
        status: requestedStatus,
        ...(nextPublishedAt ? { published_at: nextPublishedAt } : {}),
      };

      const { error } = await supabase
        .from("article_translations")
        .upsert(payload, { onConflict: "article_id,locale" });

      if (error) {
        if (isMissingSchema(error)) {
          return true;
        }
        throw error;
      }

      setDrafts((prev) => ({
        ...prev,
        [locale]: {
          ...prev[locale],
          ...override,
          title: cleanTitle,
          pullQuotes: cleanQuotes,
          status: requestedStatus,
          publishedAt: nextPublishedAt,
          dirty: false,
          saved: true,
        },
      }));

      revalidateArticle(targetSlug);
      if (!silent && !quietSuccess) {
        toast(
          `${LOCALE_META[locale].englishName} ${requestedStatus === "published" ? "published" : "draft saved"}.`,
          "success"
        );
      }
      return true;
    } catch (error) {
      if (!silent) {
        const msg =
          error instanceof Error
            ? error.message
            : typeof error === "object" &&
                error !== null &&
                "message" in error &&
                typeof (error as { message?: unknown }).message === "string" &&
                (error as { message: string }).message.trim() !== ""
              ? (error as { message: string }).message
              : `Could not save ${LOCALE_META[locale].englishName}.`;
        toast(msg, "error");
      }
      return false;
    } finally {
      if (manageBusy) setBusyLocale(null);
    }
  }

  async function publishAllFilled(
    englishDraft: Partial<TranslationDraft>,
    publishEnglish: () => Promise<boolean>
  ): Promise<void> {
    if (!articleId) {
      toast("Save the article first before publishing all versions.", "error");
      return;
    }

    setBusyLocale("all");
    const published: string[] = [];
    const failed: string[] = [];

    try {
      const enFull: TranslationDraft = { ...draftsRef.current.en, ...englishDraft };
      if (isDraftFilled(enFull)) {
        const okMain = await publishEnglish();
        if (okMain) published.push(LOCALE_META.en.englishName);
        else failed.push(LOCALE_META.en.englishName);
      }

      for (const locale of LOCALES) {
        if (locale === "en") continue;
        const d = draftsRef.current[locale];
        if (!isDraftFilled(d)) continue;
        const ok = await saveTranslation(locale, "published", undefined, {
          manageBusy: false,
        });
        if (ok) published.push(LOCALE_META[locale].englishName);
        else failed.push(LOCALE_META[locale].englishName);
      }

      if (published.length === 0 && failed.length === 0) {
        toast("No filled language versions found to publish.", "info");
      } else if (failed.length === 0) {
        toast(`Published: ${published.join(", ")}.`, "success");
      } else {
        toast(
          `Published: ${published.join(", ") || "none"}. Needs attention: ${failed.join(", ")}.`,
          "error"
        );
      }
    } finally {
      setBusyLocale(null);
    }
  }

  return {
    drafts,
    busyLocale,
    updateField,
    saveTranslation,
    publishAllFilled,
  };
}
