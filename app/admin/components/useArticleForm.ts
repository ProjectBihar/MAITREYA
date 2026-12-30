"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "../../../lib/supabase/client";
import {
  cleanupUploadedMedia,
  uploadArticleImage,
  type UploadedMedia,
} from "../../../lib/supabase/upload";
import { isAllowedImageUpload } from "../../../lib/media-safety";
import {
  readingTimeMinutes,
  wordCount,
  type ArticleContent,
} from "../../../lib/content-model";
import { ARTICLE_FORMATS, isArticleFormat } from "../../../lib/article-format";
import {
  DEFAULT_OG_ALIGN,
  DEFAULT_OG_FOCAL_X,
  DEFAULT_OG_FOCAL_Y,
  normaliseOgAlign,
  normaliseOgFocal,
  trimOrNull,
  type OgAlign,
  type OgFocal,
} from "../../../lib/social-card";
import type { Option } from "../../../lib/types";
import { revalidateArticle } from "../../../lib/revalidate-client";
import { toast } from "./Toasts";

export type { Option };

export type ExistingArticle = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  status: string;
  featured: boolean;
  editorial_order: number;
  author_id: string | null;
  category_id: string | null;
  cover_image_id: string | null;
  cover_url: string | null;
  cover_alt: string | null;
  cover_caption: string | null;
  cover_credit: string | null;
  published_at: string | null;
  publish_at?: string | null;
  content: ArticleContent;
  meta_description?: string | null;
  corrected_note?: string | null;
  updated_at?: string | null;
  format?: string | null;
  /* Migration 0023 — the SOCIAL CARD section. All optional: pre-0023 rows. */
  og_title?: string | null;
  og_description?: string | null;
  og_image_id?: string | null;
  og_image_url?: string | null;
  og_image_x?: number | null;
  og_image_y?: number | null;
  og_text_align?: string | null;
};

const SEND_LETTER_KEY_PREFIX = "maitreya:send-letter:";

function readStoredSendLetter(articleId?: string): boolean {
  if (!articleId || typeof window === "undefined") return true;
  try {
    const raw = window.sessionStorage.getItem(`${SEND_LETTER_KEY_PREFIX}${articleId}`);
    if (raw === "0") return false;
    if (raw === "1") return true;
  } catch {
    // Ignore storage access errors.
  }
  return true;
}

function writeStoredSendLetter(articleId: string | undefined, value: boolean) {
  if (!articleId || typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      `${SEND_LETTER_KEY_PREFIX}${articleId}`,
      value ? "1" : "0"
    );
  } catch {
    // Ignore storage access errors.
  }
}

function clearStoredSendLetter(articleId: string | undefined) {
  if (!articleId || typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(`${SEND_LETTER_KEY_PREFIX}${articleId}`);
  } catch {
    // Ignore storage access errors.
  }
}

function makeSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

async function triggerPublishNotify(articleId: string): Promise<{
  ok: boolean;
  sent: number;
  skipped: boolean;
}> {
  try {
    const response = await fetch("/api/newsletter/notify-published", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articleId }),
      credentials: "include",
    });
    if (!response.ok) return { ok: false, sent: 0, skipped: false };
    const result = (await response.json()) as {
      sent?: number;
      skipped?: boolean;
    };
    return { ok: true, sent: result.sent ?? 0, skipped: result.skipped ?? false };
  } catch {
    return { ok: false, sent: 0, skipped: false };
  }
}

export type EnglishSaveInfo = {
  articleId: string;
  slug: string;
  effectiveStatus: "draft" | "published";
  isScheduled: boolean;
  title: string;
  summary: string | null;
  body: unknown;
  metaDescription: string | null;
  correctedNote: string | null;
  publishedAt: string | null;
  silent: boolean;
};

export function useArticleForm(
  mode: "new" | "edit",
  authors: Option[],
  categories: Option[],
  article?: ExistingArticle,
  onEnglishSaved?: (info: EnglishSaveInfo) => Promise<void> | void
) {
  const router = useRouter();
  const supabase = createClient() as SupabaseClient;
  const onEnglishSavedRef = useRef(onEnglishSaved);
  onEnglishSavedRef.current = onEnglishSaved;

  const [title, setTitle] = useState(article?.title ?? "");
  const [subtitle, setSubtitle] = useState(article?.subtitle ?? "");
  const [metaDescription, setMetaDescription] = useState(
    article?.meta_description ?? ""
  );
  const [correctedNote, setCorrectedNote] = useState(
    article?.corrected_note ?? ""
  );
  const [format, setFormat] = useState(
    article?.format && isArticleFormat(article.format)
      ? article.format
      : "essay"
  );
  const [slug, setSlug] = useState(article?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(mode === "edit");

  const [authorId, setAuthorId] = useState(
    article?.author_id ?? authors[0]?.id ?? ""
  );
  const [categoryId, setCategoryId] = useState(
    article?.category_id ?? categories[0]?.id ?? ""
  );

  const [publishAt, setPublishAt] = useState(
    article?.publish_at ? article.publish_at.slice(0, 16) : ""
  );

  /* Per-publish letter control (default on). Preserved across draft save redirects. */
  const [sendLetter, setSendLetterState] = useState(true);

  useEffect(() => {
    if (mode === "edit" && article?.id) {
      setSendLetterState(readStoredSendLetter(article.id));
    }
  }, [mode, article?.id]);

  const setSendLetter = useCallback(
    (value: boolean) => {
      setSendLetterState(value);
      writeStoredSendLetter(article?.id, value);
    },
    [article?.id]
  );

  const [doc, setDoc] = useState<unknown>(article?.content ?? undefined);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(
    article?.cover_url ?? null
  );
  const [coverRemoved, setCoverRemoved] = useState(false);
  const [coverAlt, setCoverAlt] = useState(article?.cover_alt ?? "");
  const [coverCaption, setCoverCaption] = useState(article?.cover_caption ?? "");
  const [coverCredit, setCoverCredit] = useState(article?.cover_credit ?? "");

  /*
   * SOCIAL CARD (migration 0023).
   *
   * Same shape as the cover — a pending file, a display URL, a flag recording
   * that the override was cleared, and a ref holding the persisted identity —
   * because the same failure modes apply: a stale `article` prop must not
   * resurrect a cleared image on the next save, and an upload that never
   * reaches the row must not be left behind in Storage.
   *
   * Overrides are stored as NULL when the editor supplies nothing, never as a
   * copy of the headline or standfirst, so inheritance stays real: change the
   * article's title and an unconfigured social card follows it.
   */
  const [ogTitle, setOgTitle] = useState(article?.og_title ?? "");
  const [ogDescription, setOgDescription] = useState(
    article?.og_description ?? ""
  );
  const [ogImageFile, setOgImageFile] = useState<File | null>(null);
  const [ogImagePreview, setOgImagePreview] = useState<string | null>(
    article?.og_image_url ?? null
  );
  const [ogImageRemoved, setOgImageRemoved] = useState(false);
  const [ogFocal, setOgFocalState] = useState<OgFocal>(() =>
    normaliseOgFocal(article?.og_image_x, article?.og_image_y)
  );
  const [ogAlign, setOgAlignState] = useState<OgAlign>(() =>
    normaliseOgAlign(article?.og_text_align)
  );

  const [busy, setBusy] = useState<"saving" | "publishing" | null>(null);
  const [saveState, setSaveState] = useState<
    "idle" | "dirty" | "saving" | "saved" | "error"
  >(mode === "edit" ? "idle" : "dirty");
  const [saveIssue, setSaveIssue] = useState<string | null>(null);

  const dirtyRef = useRef(false);
  const saveInFlightRef = useRef(false);
  const editVersionRef = useRef(0);
  const autosaveBlockedRef = useRef(false);
  const slugEditedRef = useRef(slugEdited);
  slugEditedRef.current = slugEdited;

  /*
   * Live cover identity. The `article` prop is frozen at page mount, so a
   * second save in the same session (publish after autosave, ⌘S after
   * publish…) reading article.cover_image_id would STOMP a freshly
   * uploaded cover back to the page-load value. This ref tracks truth.
   */
  const currentCoverIdRef = useRef<string | null>(
    article?.cover_image_id ?? null
  );
  /* Same reason, for the social image: truth lives here, not in the prop. */
  const currentOgImageIdRef = useRef<string | null>(
    article?.og_image_id ?? null
  );
  const currentStatusRef = useRef<"draft" | "published">(
    article?.status === "published" ? "published" : "draft"
  );
  const currentUpdatedAtRef = useRef(article?.updated_at ?? null);
  const savedSlugRef = useRef(article?.slug ?? "");

  const markDirty = useCallback(() => {
    dirtyRef.current = true;
    autosaveBlockedRef.current = false;
    setSaveIssue(null);
    editVersionRef.current += 1;
    setSaveState("dirty");
  }, []);

  function updateTitle(value: string) {
    setTitle(value);

    if (!slugEditedRef.current && mode === "new") {
      setSlug(makeSlug(value));
    }

    markDirty();
  }

  function updateSlug(value: string) {
    setSlug(makeSlug(value));
    setSlugEdited(true);
    markDirty();
  }

  function handleCoverChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast("Please choose an image file.", "error");
      return;
    }

    if (!isAllowedImageUpload(file)) {
      toast("Use a JPG, PNG, WebP or GIF image.", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast("Covers must be smaller than 5 MB.", "error");
      return;
    }

    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setCoverRemoved(false);
    markDirty();
    toast("Cover attached — it uploads the next time you save.", "success");
  }

  function removeCover() {
    setCoverFile(null);
    setCoverPreview(null);
    setCoverRemoved(true);
    markDirty();
    toast("Cover removed — saved on your next save.", "info");
  }

  /* --- Social card ---------------------------------------------------- */

  function handleOgImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast("Please choose an image file.", "error");
      return;
    }

    if (!isAllowedImageUpload(file)) {
      toast("Use a JPG, PNG, WebP or GIF image.", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast("Social images must be smaller than 5 MB.", "error");
      return;
    }

    setOgImageFile(file);
    setOgImagePreview(URL.createObjectURL(file));
    setOgImageRemoved(false);
    markDirty();
    toast(
      "Social image attached — it uploads the next time you save.",
      "success"
    );
  }

  /**
   * Drop the override and fall back to the article cover.
   * Only the association is cleared: the asset itself stays in the library
   * and on Storage, exactly as it would if the editor had never picked it.
   */
  function resetOgImage() {
    setOgImageFile(null);
    setOgImagePreview(null);
    setOgImageRemoved(true);
    markDirty();
    toast("Social image cleared — the article cover is used again.", "info");
  }

  function setOgAlign(value: OgAlign) {
    if (value === ogAlign) return;
    setOgAlignState(value);
    markDirty();
  }

  function setOgFocal(value: OgFocal) {
    if (value.x === ogFocal.x && value.y === ogFocal.y) return;
    setOgFocalState(value);
    markDirty();
  }

  /**
   * Back to the automatic card: inherited headline, inherited standfirst,
   * inherited cover, centre focal point, house alignment.
   * Deliberately touches nothing else — the cover, the body and the
   * publication state are not part of this.
   */
  function resetSocialCard() {
    setOgTitle("");
    setOgDescription("");
    setOgImageFile(null);
    setOgImagePreview(null);
    setOgImageRemoved(true);
    setOgFocalState({ x: DEFAULT_OG_FOCAL_X, y: DEFAULT_OG_FOCAL_Y });
    setOgAlignState(DEFAULT_OG_ALIGN);
    markDirty();
    toast("Social card reset — the automatic card is back.", "info");
  }

  const persist = useCallback(
    async (
      requestedStatus: "draft" | "published",
      options: { silent?: boolean } = {}
    ): Promise<boolean> => {
      if (saveInFlightRef.current) {
        if (!options.silent) toast("A save is already in progress. Try again when it finishes.", "info");
        return false;
      }
      if (options.silent && autosaveBlockedRef.current) return false;
      const cleanTitle = title.trim();
      const cleanSlug = slug.trim();

      if (!cleanTitle) {
        toast("Please enter a headline before saving.", "error");
        return false;
      }

      if (!cleanSlug) {
        toast("Please enter a URL slug before saving.", "error");
        return false;
      }

      if (!doc || wordCount(doc as ArticleContent) === 0) {
        toast("The article body is still empty.", "error");
        return false;
      }

      if (!authorId || !categoryId) {
        toast("Choose both an author and a section before saving.", "error");
        return false;
      }

      if ((coverFile || currentCoverIdRef.current) && !coverAlt.trim()) {
        toast("Add meaningful alt text for the cover image.", "error");
        return false;
      }

      saveInFlightRef.current = true;
      const savingVersion = editVersionRef.current;
      setBusy(requestedStatus === "published" && currentStatusRef.current !== "published" ? "publishing" : "saving");
      setSaveState("saving");

      let uploadedCover: UploadedMedia | null = null;
      let uploadedOgImage: UploadedMedia | null = null;

      try {
        if (coverFile) {
          uploadedCover = await uploadArticleImage(
            supabase,
            coverFile,
            "covers",
            {
              alt: coverAlt.trim(),
              caption: coverCaption.trim() || null,
              credit: coverCredit.trim() || null,
            }
          );
        }

        if (ogImageFile) {
          /*
           * No alt field for a share image — it is not shown on the page — so
           * the article's own headline is recorded. That keeps the asset
           * meaningful if it is ever chosen as a cover, where non-empty alt
           * text is required before publication.
           */
          uploadedOgImage = await uploadArticleImage(
            supabase,
            ogImageFile,
            "social",
            { alt: cleanTitle }
          );
        }

        const coverId = uploadedCover
          ? uploadedCover.id
          : coverRemoved
            ? null
            : currentCoverIdRef.current;

        const ogImageId = uploadedOgImage
          ? uploadedOgImage.id
          : ogImageRemoved
            ? null
            : currentOgImageIdRef.current;

        const wasPublished = currentStatusRef.current === "published";

        /*
         * Scheduled publishing (Phase 7): a future publish_at turns
         * "Publish" into "Schedule" — the row stays a draft until the
         * lazy-eval promoter (/api/publish-due) flips it at due time.
         */
        const scheduledFor = publishAt ? new Date(publishAt) : null;
        const isScheduled =
          (requestedStatus === "published" || Boolean(article?.publish_at)) &&
          !wasPublished &&
          scheduledFor !== null &&
          !Number.isNaN(scheduledFor.getTime()) &&
          scheduledFor.getTime() > Date.now();

        const effectiveStatus: "draft" | "published" = isScheduled
          ? "draft"
          : requestedStatus;

        const payload: Record<string, unknown> = {
          title: cleanTitle,
          subtitle: subtitle.trim() || null,
          meta_description: metaDescription.trim() || null,
          format,
          slug: cleanSlug,
          author_id: authorId,
          category_id: categoryId,
          cover_image_id: coverId,
          content: doc,
          status: effectiveStatus,
          /*
           * Social card — saved with every article write, draft or published,
           * so preparing a card never needs the piece to be live. Blank
           * inputs become NULL rather than "" so they inherit instead of
           * overriding with an empty string.
           */
          og_title: trimOrNull(ogTitle),
          og_description: trimOrNull(ogDescription),
          og_image_id: ogImageId,
          og_image_x: ogFocal.x,
          og_image_y: ogFocal.y,
          og_text_align: ogAlign,
        };

        const trimmedCorrection = correctedNote.trim();
        if (trimmedCorrection) {
          payload.corrected_note = trimmedCorrection;
        } else {
          payload.corrected_note = null;
        }

        payload.publish_at = isScheduled ? scheduledFor!.toISOString() : null;

        let articleId = article?.id;
        let finalSlug = cleanSlug;
        let savedPublishedAt: string | null = article?.published_at ?? null;

        if (coverId && !uploadedCover) {
          const { error: mediaError } = await supabase
            .from("media")
            .update({
              alt_text: coverAlt.trim(),
              caption: coverCaption.trim() || null,
              credit: coverCredit.trim() || null,
            })
            .eq("id", coverId);

          if (mediaError) throw mediaError;
        }

        /*
         * Cover-integrity rule: a freshly-uploaded cover is rolled back
         * ONLY when the article write itself fails. Later steps (such as
         * revision snapshots) must never destroy a live cover link.
         */
        try {
          if (mode === "new") {
            payload.featured = false;
            payload.editorial_order = 0;
            savedPublishedAt =
              effectiveStatus === "published"
                ? new Date().toISOString()
                : null;
            payload.published_at = savedPublishedAt;

            const { data, error: insertError } = await supabase
              .from("articles")
              .insert(payload)
              .select("id, slug")
              .single();

            if (insertError || !data)
              throw insertError ?? new Error("Insert failed.");

            articleId = data.id as string;
            finalSlug = data.slug as string;
          } else {
            if (
              effectiveStatus === "published" &&
              !wasPublished &&
              !article?.published_at
            ) {
              savedPublishedAt = new Date().toISOString();
              payload.published_at = savedPublishedAt;
            }

            /* Retire legacy featured flags when an article becomes a draft. */
            if (effectiveStatus !== "published") {
              payload.featured = false;
              payload.editorial_order = 0;
            }

            const update = supabase
              .from("articles")
              .update(payload)
              .eq("id", article!.id)
              .eq("status", currentStatusRef.current);

            const { data: updated, error: updateError } = await (
              currentUpdatedAtRef.current
                ? update.eq("updated_at", currentUpdatedAtRef.current)
                : update
            ).select("id, updated_at, status, slug").maybeSingle();

            if (updateError) throw updateError;
            if (!updated) {
              throw new Error("This article changed in another tab. Your edits remain here; reload to review the newer version before saving.");
            }
            currentUpdatedAtRef.current = updated.updated_at as string;
          }
        } catch (writeError) {
          /*
           * Both uploads are rolled back, together, and only here: a social
           * image that was never linked must not survive as an orphan, while
           * a step that runs after the row is written (revision snapshots)
           * must never reach this catch and destroy a live image.
           */
          const orphaned = [uploadedCover, uploadedOgImage].filter(
            (item): item is NonNullable<typeof item> => Boolean(item)
          );
          uploadedCover = null;
          uploadedOgImage = null;
          if (orphaned.length) await cleanupUploadedMedia(supabase, orphaned);
          throw writeError;
        }

        const editsArrivedDuringSave = editVersionRef.current !== savingVersion;
        dirtyRef.current = editsArrivedDuringSave;
        setSaveIssue(null);
        setSaveState(editsArrivedDuringSave ? "dirty" : "saved");
        if (!editsArrivedDuringSave) {
          setCoverFile(null);
          setOgImageFile(null);
        }
        currentStatusRef.current = effectiveStatus;

        /* Track persisted truth for every future save in this session. */
        if (uploadedCover) {
          currentCoverIdRef.current = uploadedCover.id;
          if (uploadedCover.publicUrl && !editsArrivedDuringSave) {
            setCoverPreview(uploadedCover.publicUrl);
          }
        } else if (coverRemoved) {
          currentCoverIdRef.current = null;
          if (!editsArrivedDuringSave) setCoverPreview(null);
        }

        if (uploadedOgImage) {
          currentOgImageIdRef.current = uploadedOgImage.id;
          if (uploadedOgImage.publicUrl && !editsArrivedDuringSave) {
            setOgImagePreview(uploadedOgImage.publicUrl);
          }
        } else if (ogImageRemoved) {
          currentOgImageIdRef.current = null;
          if (!editsArrivedDuringSave) setOgImagePreview(null);
        }

        /*
         * Revision snapshot (Phase 7): capture the state that just went
         * live so any publish is restorable. Silent — never blocks the
         * editorial loop.
         */
        if (effectiveStatus === "published" && articleId && (!wasPublished || !options.silent)) {
          const { error: revisionError } = await supabase
            .from("article_revisions")
            .insert({
              article_id: articleId,
              title: cleanTitle,
              subtitle: subtitle.trim() || null,
              content: doc,
              origin: wasPublished ? "manual" : "publish",
            });

          if (revisionError) {
            toast(
              "Published, but the safety snapshot failed. Create a manual snapshot now.",
              "error"
            );
          }
        }

        if (!options.silent) {
          const coverNote = uploadedCover ? " · cover uploaded" : "";
          toast(isScheduled
            ? `Scheduled for ${scheduledFor!.toLocaleString("en-GB")}.`
            : effectiveStatus === "published"
              ? `${wasPublished ? "Live article updated" : "Article published"}.${coverNote}`
              : `Draft saved.${coverNote}`, "success");
        }

        if (
          effectiveStatus === "published" &&
          !wasPublished &&
          !isScheduled &&
          articleId
        ) {
          if (!sendLetter) {
            toast("Published without the letter.", "info");
          } else {
            const notified = await triggerPublishNotify(articleId);
            if (!notified.ok) {
              toast(
                "Published, but the publication email needs attention. Check delivery configuration before retrying.",
                "error"
              );
            } else if (!notified.skipped && notified.sent > 0) {
              toast(
                `Letter sent to ${notified.sent} subscriber${notified.sent === 1 ? "" : "s"}.`,
                "success"
              );
            } else if (!notified.skipped) {
              toast(
                "Published. No confirmed subscribers yet — the letter will go out on a later publish once readers join.",
                "info"
              );
            }
          }
        }

        const previousSlug = savedSlugRef.current;
        savedSlugRef.current = finalSlug;

        if (articleId && onEnglishSavedRef.current) {
          await onEnglishSavedRef.current({
            articleId,
            slug: finalSlug,
            effectiveStatus,
            isScheduled,
            title: cleanTitle,
            summary: subtitle.trim() || null,
            body: doc,
            metaDescription: metaDescription.trim() || null,
            correctedNote: trimmedCorrection || null,
            publishedAt: savedPublishedAt,
            silent: Boolean(options.silent),
          });
        }

        if (mode === "new") {
          if (articleId) {
            writeStoredSendLetter(articleId, sendLetter);
          }
          router.push(`/admin/edit/${finalSlug}`);
        } else if (previousSlug !== finalSlug) {
          router.replace(`/admin/edit/${finalSlug}`);
        }

        if (effectiveStatus === "published" && !isScheduled && articleId) {
          clearStoredSendLetter(articleId);
        }

        revalidateArticle(previousSlug);
        if (previousSlug !== finalSlug) revalidateArticle(finalSlug);

        /*
         * NOTE: deliberately NO router.refresh() here. It remounts the
         * server context and re-seeds client state from the fresh
         * `article` prop — resurrecting a just-removed cover preview.
         * Cover truth lives in currentCoverIdRef instead.
         */

        return true;
      } catch (error) {
        autosaveBlockedRef.current = true;
        dirtyRef.current = true;
        setSaveState("error");
        setSaveIssue("Save failed — review the error and retry.");

        toast(
          error instanceof Error
            ? error.message
            : "Could not save the article.",
          "error"
        );

        return false;
      } finally {
        saveInFlightRef.current = false;
        setBusy(null);
      }
    },
    [
      title,
      slug,
      subtitle,
      metaDescription,
      correctedNote,
      format,
      authorId,
      categoryId,
      doc,
      coverFile,
      coverRemoved,
      coverAlt,
      coverCaption,
      coverCredit,
      ogTitle,
      ogDescription,
      ogImageFile,
      ogImageRemoved,
      ogFocal,
      ogAlign,
      publishAt,
      sendLetter,
      article,
      mode,
      router,
      supabase,
    ]
  );

  /*
   * Manual snapshot (Phase 7): founder-visible checkpoint that also
   * serves as the entry point for risky edits.
   */
  const saveSnapshot = useCallback(async (): Promise<boolean> => {
    if (!article || !doc) {
      toast("Nothing to snapshot yet.", "error");
      return false;
    }

    const { error } = await supabase.from("article_revisions").insert({
      article_id: article.id,
      title: title.trim() || article.title,
      subtitle: subtitle.trim() || null,
      content: doc,
      origin: "manual",
    });

    if (error) {
      toast("Snapshot failed.", "error");
      return false;
    }

    toast("Snapshot saved.", "success");
    return true;
  }, [article, doc, title, subtitle, supabase]);

  const persistRef = useRef(persist);
  persistRef.current = persist;

  /*
   * Status-preserving save: editing a live article and saving must keep
   * it live — demotion happens ONLY via the explicit dashboard Unpublish.
   * Used by the save button, ⌘S, and autosave.
   */
  const persistPreservingStatus = useCallback(
    (options: { silent?: boolean } = {}) =>
      persistRef.current(currentStatusRef.current, options),
    []
  );

  /* Autosave — edit mode only; debounced; never changes status. */

  useEffect(() => {
    if (mode !== "edit") return;
    if (busy) return;

    const timer = setTimeout(() => {
      if (dirtyRef.current) {
        void persistPreservingStatus({ silent: true });
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [
    title,
    subtitle,
    metaDescription,
    correctedNote,
    format,
    slug,
    authorId,
    categoryId,
    doc,
    coverFile,
    coverRemoved,
    ogTitle,
    ogDescription,
    ogImageFile,
    ogImageRemoved,
    ogFocal,
    ogAlign,
    publishAt,
    mode,
    busy,
    persistPreservingStatus,
  ]);

  /* Shortcuts: ⌘S save (preserves status) · ⌘↵ publish */

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const metaOrCtrl = event.metaKey || event.ctrlKey;

      if (metaOrCtrl && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void persistPreservingStatus();
      }

      if (metaOrCtrl && event.key === "Enter") {
        event.preventDefault();
        void persistRef.current("published");
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [persistPreservingStatus]);

  /*
   * Unsaved-change guard: a cover attached (or any edit) that has not
   * reached the database yet must survive an accidental tab close or
   * reload — the browser asks before discarding.
   */
  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  /* Next.js client navigation does not fire beforeunload. Intercept ordinary
   * same-tab admin links while edits are unsaved; new-tab previews stay usable.
   */
  useEffect(() => {
    function onLinkClick(event: MouseEvent) {
      if (!dirtyRef.current || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const origin = event.target;
      if (!(origin instanceof Element)) return;
      const link = origin.closest("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin ||
          (destination.pathname === window.location.pathname &&
           destination.search === window.location.search)) return;
      if (window.confirm("You have unsaved changes. Leave this article and discard them?")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }

    document.addEventListener("click", onLinkClick, true);
    return () => document.removeEventListener("click", onLinkClick, true);
  }, []);

  const stats = useMemo(() => {
    const words = doc ? wordCount(doc as ArticleContent) : 0;

    return {
      words,
      minutes: readingTimeMinutes(
        (doc ?? { type: "doc", content: [] }) as ArticleContent
      ),
    };
  }, [doc]);

  const statusLabel =
    busy === "publishing"
      ? "Publishing…"
      : busy === "saving"
        ? "Saving…"
        : saveState === "saving"
          ? "Saving…"
        : saveState === "saved"
            ? "Saved"
            : saveState === "error"
              ? saveIssue ?? "Save failed — review the error and retry"
            : saveState === "dirty"
              ? "Unsaved edits"
              : "Up to date";

  return {
    title,
    subtitle,
    metaDescription,
    correctedNote,
    format,
    slug,
    authorId,
    categoryId,
    doc,
    coverPreview,
    coverAlt,
    coverCaption,
    coverCredit,
    /* SOCIAL CARD */
    ogTitle,
    ogDescription,
    ogImagePreview,
    ogImageFile,
    ogFocal,
    ogAlign,
    busy,
    statusLabel,
    saveFailed: saveState === "error",
    isDirty: saveState === "dirty" || saveState === "saving" || saveState === "error",
    isPublished: currentStatusRef.current === "published",
    stats,
    setDoc: (json: unknown) => {
      setDoc(json);
      markDirty();
    },
    setSubtitle: (value: string) => {
      setSubtitle(value);
      markDirty();
    },
    setMetaDescription: (value: string) => {
      setMetaDescription(value);
      markDirty();
    },
    setCorrectedNote: (value: string) => {
      setCorrectedNote(value);
      markDirty();
    },
    setFormat: (value: string) => {
      setFormat(isArticleFormat(value) ? value : "essay");
      markDirty();
    },
    formatOptions: ARTICLE_FORMATS,
    setAuthorId: (id: string) => {
      setAuthorId(id);
      markDirty();
    },
    setCategoryId: (id: string) => {
      setCategoryId(id);
      markDirty();
    },
    updateTitle,
    updateSlug,
    handleCoverChange,
    removeCover,
    setOgTitle: (value: string) => {
      setOgTitle(value);
      markDirty();
    },
    setOgDescription: (value: string) => {
      setOgDescription(value);
      markDirty();
    },
    handleOgImageChange,
    resetOgImage,
    setOgAlign,
    setOgFocal,
    resetSocialCard,
    setCoverAlt: (value: string) => {
      setCoverAlt(value);
      markDirty();
    },
    setCoverCaption: (value: string) => {
      setCoverCaption(value);
      markDirty();
    },
    setCoverCredit: (value: string) => {
      setCoverCredit(value);
      markDirty();
    },
    persist,
    persistPreservingStatus,
    saveSnapshot,
    publishAt,
    setPublishAt: (value: string) => {
      setPublishAt(value);
      markDirty();
    },
    sendLetter,
    setSendLetter,
    createAuthor: async (name: string): Promise<Option | null> => {
      const trimmed = name.trim();
      if (!trimmed) return null;

      const slug = trimmed
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");

      let insert = await supabase
        .from("authors")
        .insert({ name: trimmed, slug })
        .select("id, name, slug")
        .single();

      /*
       * Migration 0003 (author slugs) may not be applied yet — PostgREST
       * rejects the whole row when the column is absent. Retry without
       * it rather than failing the author's first assignment.
       */
      if (insert.error && (insert.error as { code?: string }).code === "PGRST204") {
        insert = await supabase
          .from("authors")
          .insert({ name: trimmed })
          .select("id, name")
          .single();
      }

      const { data, error } = insert;

      if (error || !data) {
        toast(
          error?.code === "23505"
            ? "An author with that name already exists."
            : "Could not create author.",
          "error"
        );
        return null;
      }

      toast("Author created.", "success");
      return data as Option;
    },
    createCategory: async (name: string): Promise<Option | null> => {
      const trimmed = name.trim();
      if (!trimmed) return null;

      const slug = trimmed
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");

      let insert = await supabase
        .from("categories")
        .insert({ name: trimmed, slug })
        .select("id, name, slug")
        .single();

      if (insert.error && (insert.error as { code?: string }).code === "PGRST204") {
        insert = await supabase
          .from("categories")
          .insert({ name: trimmed })
          .select("id, name")
          .single();
      }

      const { data, error } = insert;

      if (error || !data) {
        toast(
          error?.code === "23505"
            ? "A section with that name already exists."
            : "Could not create section.",
          "error"
        );
        return null;
      }

      toast("Section created.", "success");
      return data as Option;
    },
  };
}

/**
 * Everything the article editor exposes, for the sections rendered beside the
 * manuscript (STORY DETAILS, COVER ART, SOCIAL CARD).
 */
export type ArticleFormApi = ReturnType<typeof useArticleForm>;
