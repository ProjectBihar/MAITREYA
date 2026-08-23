"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "../../../lib/supabase/client";
import {
  cleanupUploadedMedia,
  uploadArticleImage,
} from "../../../lib/supabase/upload";
import {
  readingTimeMinutes,
  wordCount,
  type ArticleContent,
} from "../../../lib/content-model";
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
  published_at: string | null;
  content: ArticleContent;
};

function makeSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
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

  const [doc, setDoc] = useState<unknown>(article?.content ?? undefined);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(
    article?.cover_url ?? null
  );
  const [coverRemoved, setCoverRemoved] = useState(false);

  const [busy, setBusy] = useState<"saving" | "publishing" | null>(null);
  const [saveState, setSaveState] = useState<
    "idle" | "dirty" | "saving" | "saved"
  >(mode === "edit" ? "idle" : "dirty");

  const dirtyRef = useRef(false);
  const slugEditedRef = useRef(slugEdited);
  slugEditedRef.current = slugEdited;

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

    if (file.size > 5 * 1024 * 1024) {
      toast("Covers must be smaller than 5 MB.", "error");
      return;
    }

    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setCoverRemoved(false);
    markDirty();
    toast("Cover attached — remember to save.", "success");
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

      let uploadedCover: { id: string; storagePath: string } | null = null;

      try {
        if (coverFile) {
          uploadedCover = await uploadArticleImage(
            supabase,
            coverFile,
            "covers",
            { alt: cleanTitle }
          );
        }

        const coverId = uploadedCover
          ? uploadedCover.id
          : coverRemoved
            ? null
            : (article?.cover_image_id ?? null);

        const wasPublished = article?.status === "published";

        const payload: Record<string, unknown> = {
          title: cleanTitle,
          subtitle: subtitle.trim() || null,
          slug: cleanSlug,
          author_id: authorId,
          category_id: categoryId,
          cover_image_id: coverId,
          content: doc,
          status: requestedStatus,
        };

        let articleId = article?.id;
        let finalSlug = cleanSlug;

        if (mode === "new") {
          payload.featured = false;
          payload.editorial_order = 0;
          payload.published_at =
            requestedStatus === "published"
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
            requestedStatus === "published" &&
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
          payload.featured = requestedStatus === "published" ? featured : false;
          payload.editorial_order =
            requestedStatus === "published" && featured
              ? Math.max(1, editorialOrder)
              : 0;

          const { error: updateError } = await supabase
            .from("articles")
            .update(payload)
            .eq("id", article!.id);

          if (updateError) throw updateError;
        }

        if (requestedStatus === "published" && featured && articleId) {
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

        if (!options.silent) {
          toast(
            requestedStatus === "published"
              ? "Article published."
              : "Draft saved.",
            "success"
          );
        }

        if (mode === "new") {
          router.push(`/admin/edit/${finalSlug}`);
        }

        revalidateArticle(mode === "new" ? finalSlug : article?.slug);

        return true;
      } catch (error) {
        if (uploadedCover) {
          void cleanupUploadedMedia(supabase, [uploadedCover]);
        }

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
      authorId,
      categoryId,
      doc,
      coverFile,
      coverRemoved,
      featured,
      editorialOrder,
      article,
      mode,
      router,
      supabase,
    ]
  );

  const persistRef = useRef(persist);
  persistRef.current = persist;

  /* Autosave — edit mode only; drafts only; debounced. */

  useEffect(() => {
    if (mode !== "edit") return;
    if (busy) return;

    const timer = setTimeout(() => {
      if (dirtyRef.current) {
        void persistRef.current("draft", { silent: true });
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [
    title,
    subtitle,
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
  ]);

  /* Shortcuts: ⌘S save draft · ⌘↵ publish */

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const metaOrCtrl = event.metaKey || event.ctrlKey;

      if (metaOrCtrl && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void persistRef.current("draft");
      }

      if (metaOrCtrl && event.key === "Enter") {
        event.preventDefault();
        void persistRef.current("published");
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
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
    slug,
    authorId,
    categoryId,
    featured,
    editorialOrder,
    doc,
    coverPreview,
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
    persist,
    createAuthor: async (name: string): Promise<Option | null> => {
      const trimmed = name.trim();
      if (!trimmed) return null;

      const slug = trimmed
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");

      const { data, error } = await supabase
        .from("authors")
        .insert({ name: trimmed, slug })
        .select("id, name, slug")
        .single();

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

      const { data, error } = await supabase
        .from("categories")
        .insert({ name: trimmed, slug })
        .select("id, name, slug")
        .single();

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
