"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "../../../lib/supabase/client";
import {
  cleanupUploadedMedia,
  uploadArticleImage,
} from "../../../lib/supabase/upload";
import { isAllowedImageUpload } from "../../../lib/media-safety";
import {
  readingTimeMinutes,
  wordCount,
  type ArticleContent,
} from "../../../lib/content-model";
import { ARTICLE_FORMATS, isArticleFormat } from "../../../lib/article-format";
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
  cover_credit: string | null;
  published_at: string | null;
  publish_at?: string | null;
  content: ArticleContent;
  meta_description?: string | null;
  corrected_note?: string | null;
  updated_at?: string | null;
  format?: string | null;
};

function makeSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

async function triggerPublishNotify(articleId: string) {
  try {
    await fetch("/api/newsletter/notify-published", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articleId }),
      credentials: "include",
    });
  } catch {
    // Newsletter send must never block publishing.
  }
}

export function useArticleForm(
  mode: "new" | "edit",
  authors: Option[],
  categories: Option[],
  article?: ExistingArticle
) {
  const router = useRouter();
  const supabase = createClient() as SupabaseClient;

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

  const [featured, setFeatured] = useState(article?.featured ?? false);
  const [editorialOrder, setEditorialOrder] = useState(
    article?.editorial_order ?? 0
  );

  const [publishAt, setPublishAt] = useState(
    article?.publish_at ? article.publish_at.slice(0, 16) : ""
  );

  const [doc, setDoc] = useState<unknown>(article?.content ?? undefined);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(
    article?.cover_url ?? null
  );
  const [coverRemoved, setCoverRemoved] = useState(false);
  const [coverAlt, setCoverAlt] = useState(article?.cover_alt ?? "");
  const [coverCredit, setCoverCredit] = useState(article?.cover_credit ?? "");

  const [busy, setBusy] = useState<"saving" | "publishing" | null>(null);
  const [saveState, setSaveState] = useState<
    "idle" | "dirty" | "saving" | "saved"
  >(mode === "edit" ? "idle" : "dirty");

  const dirtyRef = useRef(false);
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

  const markDirty = useCallback(() => {
    dirtyRef.current = true;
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
      toast("SVG and unsupported image types are not allowed.", "error");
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

  const persist = useCallback(
    async (
      requestedStatus: "draft" | "published",
      options: { silent?: boolean } = {}
    ): Promise<boolean> => {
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

      setBusy(requestedStatus === "published" ? "publishing" : "saving");
      if (!options.silent) setSaveState("saving");

      let uploadedCover: {
        id: string;
        storagePath: string;
        publicUrl: string | null;
      } | null = null;

      try {
        if (coverFile) {
          uploadedCover = await uploadArticleImage(
            supabase,
            coverFile,
            "covers",
            {
              alt: coverAlt.trim() || cleanTitle,
              credit: coverCredit.trim() || null,
            }
          );
        }

        const coverId = uploadedCover
          ? uploadedCover.id
          : coverRemoved
            ? null
            : currentCoverIdRef.current;

        const wasPublished = article?.status === "published";

        /*
         * Scheduled publishing (Phase 7): a future publish_at turns
         * "Publish" into "Schedule" — the row stays a draft until the
         * lazy-eval promoter (/api/publish-due) flips it at due time.
         */
        const scheduledFor = publishAt ? new Date(publishAt) : null;
        const isScheduled =
          requestedStatus === "published" &&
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
        };

        const trimmedCorrection = correctedNote.trim();
        if (trimmedCorrection) {
          payload.corrected_note = trimmedCorrection;
          if (effectiveStatus === "published" || wasPublished) {
            payload.updated_at = new Date().toISOString();
          }
        } else {
          payload.corrected_note = null;
        }

        /* Only include publish_at when the migration has been applied
           AND the value is non-null — sending a column name that doesn't
           exist in the schema causes PostgREST to reject the entire row. */
        if (isScheduled) {
          payload.publish_at = scheduledFor!.toISOString();
        }

        let articleId = article?.id;
        let finalSlug = cleanSlug;

        /*
         * Cover-integrity rule: a freshly-uploaded cover is rolled back
         * ONLY when the article write itself fails. Later steps (featured
         * RPC, revision snapshot) must never destroy a live cover link.
         */
        try {
          if (mode === "new") {
            payload.featured = false;
            payload.editorial_order = 0;
            payload.published_at =
              effectiveStatus === "published"
                ? new Date().toISOString()
                : null;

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
              payload.published_at = new Date().toISOString();
            }

            /*
             * Featured positions are owned by the database ordering
             * function, so they are written through RPC below rather
             * than trusted to this direct update.
             */
            payload.featured =
              effectiveStatus === "published" ? featured : false;
            payload.editorial_order =
              effectiveStatus === "published" && featured
                ? Math.max(1, editorialOrder)
                : 0;

            const { error: updateError } = await supabase
              .from("articles")
              .update(payload)
              .eq("id", article!.id);

            if (updateError) throw updateError;
          }
        } catch (writeError) {
          if (uploadedCover) {
            const failed = uploadedCover;
            uploadedCover = null;
            void cleanupUploadedMedia(supabase, [failed]);
          }
          throw writeError;
        }

        if (effectiveStatus === "published" && featured && articleId) {
          const { error: rpcError } = await supabase.rpc(
            "set_article_editorial_order",
            {
              p_article_id: articleId,
              p_featured: true,
              p_editorial_order: Math.max(1, editorialOrder),
            }
          );

          if (rpcError) throw rpcError;
        }

        dirtyRef.current = false;
        setSaveState("saved");
        setCoverFile(null);

        /* Track persisted truth for every future save in this session. */
        if (uploadedCover) {
          currentCoverIdRef.current = uploadedCover.id;
          if (uploadedCover.publicUrl) {
            setCoverPreview(uploadedCover.publicUrl);
          }
        } else if (coverRemoved) {
          currentCoverIdRef.current = null;
          setCoverPreview(null);
        }

        /*
         * Revision snapshot (Phase 7): capture the state that just went
         * live so any publish is restorable. Silent — never blocks the
         * editorial loop.
         */
        if (effectiveStatus === "published" && articleId) {
          void supabase
            .from("article_revisions")
            .insert({
              article_id: articleId,
              title: cleanTitle,
              subtitle: subtitle.trim() || null,
              content: doc,
              origin: "publish",
            })
            .then(undefined, () => undefined);
        }

        if (!options.silent) {
          const coverNote = uploadedCover ? " · cover uploaded" : "";
          toast(
            isScheduled
              ? `Scheduled for ${scheduledFor!.toLocaleString("en-GB")}.`
              : effectiveStatus === "published"
                ? `Article published.${coverNote}`
                : `Draft saved.${coverNote}`,
            "success"
          );
        }

        if (mode === "new") {
          router.push(`/admin/edit/${finalSlug}`);
        }

        revalidateArticle(mode === "new" ? finalSlug : article?.slug);

        if (
          effectiveStatus === "published" &&
          !wasPublished &&
          !isScheduled &&
          articleId
        ) {
          void triggerPublishNotify(articleId);
        }

        /*
         * NOTE: deliberately NO router.refresh() here. It remounts the
         * server context and re-seeds client state from the fresh
         * `article` prop — resurrecting a just-removed cover preview.
         * Cover truth lives in currentCoverIdRef instead.
         */

        return true;
      } catch (error) {
        if (!options.silent) setSaveState("idle");

        toast(
          error instanceof Error
            ? error.message
            : "Could not save the article.",
          "error"
        );

        return false;
      } finally {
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
      coverCredit,
      featured,
      editorialOrder,
      publishAt,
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
      persistRef.current(
        article?.status === "published" ? "published" : "draft",
        options
      ),
    [article?.status]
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
    featured,
    editorialOrder,
    coverFile,
    coverRemoved,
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
    featured,
    editorialOrder,
    doc,
    coverPreview,
    coverAlt,
    coverCredit,
    busy,
    statusLabel,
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
    setFeatured: (value: boolean) => {
      setFeatured(value);
      markDirty();
    },
    setEditorialOrder: (value: number) => {
      setEditorialOrder(value);
      markDirty();
    },
    updateTitle,
    updateSlug,
    handleCoverChange,
    removeCover,
    setCoverAlt: (value: string) => {
      setCoverAlt(value);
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
