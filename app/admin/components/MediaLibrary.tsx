"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "../../../lib/supabase/client";
import { uploadArticleImage } from "../../../lib/supabase/upload";
import { isAllowedImageUpload } from "../../../lib/media-safety";
import { toast } from "./Toasts";

export type MediaItem = {
  id: string;
  filename: string;
  storage_path: string;
  alt_text: string | null;
  caption: string | null;
  credit: string | null;
  publicUrl: string;
  createdAt: string | null;
};

type Draft = {
  alt: string;
  caption: string;
  credit: string;
};

/**
 * Media library: multi-upload, inline metadata editing, and
 * delete guarded by a usage scan across articles.
 */
export default function MediaLibrary({ items, total }: { items: MediaItem[]; total: number }) {
  const router = useRouter();
  const supabase = createClient() as SupabaseClient;

  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [confirming, setConfirming] = useState<string | null>(null);

  function draftFor(item: MediaItem): Draft {
    return (
      drafts[item.id] ?? {
        alt: item.alt_text ?? "",
        caption: item.caption ?? "",
        credit: item.credit ?? "",
      }
    );
  }

  async function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (files.length === 0) return;

    setUploading(true);

    let ok = 0;

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        toast(`Skipped ${file.name} — not an image.`, "error");
        continue;
      }

      if (!isAllowedImageUpload(file)) {
        toast(`Skipped ${file.name} — use JPG, PNG, WebP or GIF.`, "error");
        continue;
      }

      if (file.size > 5 * 1024 * 1024) {
        toast(`Skipped ${file.name} — over 5 MB.`, "error");
        continue;
      }

      try {
        await uploadArticleImage(supabase, file, "library", {
          alt: file.name.replace(/\.[^.]+$/, ""),
        });

        ok++;
      } catch (error) {
        toast(
          error instanceof Error ? error.message : `Failed: ${file.name}`,
          "error"
        );
      }
    }

    setUploading(false);

    if (ok > 0) {
      toast(`${ok} image${ok === 1 ? "" : "s"} added to the library.`, "success");
      router.push("/admin/media");
      router.refresh();
    }
  }

  async function saveMeta(item: MediaItem) {
    const draft = draftFor(item);

    const { data: saved, error } = await supabase
      .from("media")
      .update({
        alt_text: draft.alt.trim() || null,
        caption: draft.caption.trim() || null,
        credit: draft.credit.trim() || null,
      })
      .eq("id", item.id)
      .select("id")
      .maybeSingle();

    if (error || !saved) {
      toast(error?.message ?? "No image metadata was changed. Refresh and retry.", "error");
      return;
    }

    toast("Metadata saved.", "success");
    router.refresh();
  }

  /**
   * Usage scan before deletion: cover references are a direct column
   * match; inline usage is detected by scanning article content JSON
   * for the media id — crude but exact at this scale, and cheap.
   */
  async function usageCount(item: MediaItem): Promise<number> {
    const { count: coverCount, error: coverError } = await supabase
      .from("articles")
      .select("id", { count: "exact", head: true })
      .eq("cover_image_id", item.id);
    if (coverError) throw coverError;

    let uses = coverCount ?? 0;

    // Paginate: PostgREST caps a single response, and a partial scan must
    // never make an in-use image appear safe to delete.
    for (let offset = 0; ; offset += 500) {
      const { data: contents, error } = await supabase
        .from("articles")
        .select("content")
        .range(offset, offset + 499);
      if (error) throw error;
      for (const row of (contents ?? []) as Array<{ content: unknown }>) {
        if (JSON.stringify(row.content).includes(item.id)) uses++;
      }
      if (!contents || contents.length < 500) break;
    }

    return uses;
  }

  async function remove(item: MediaItem) {
    let uses: number;
    try {
      uses = await usageCount(item);
    } catch {
      toast("Could not verify whether this image is in use. Nothing was deleted.", "error");
      setConfirming(null);
      return;
    }

    if (uses > 0) {
      setConfirming(null);
      toast(
        `In use by ${uses} article${uses === 1 ? "" : "s"} — remove it there first.`,
        "error"
      );
      return;
    }

    // Delete the database reference first. The database trigger rechecks
    // cover/inline use at mutation time; a storage failure then leaves an
    // orphan file, not a broken article or library record.
    const { data: deleted, error: rowError } = await supabase
      .from("media")
      .delete()
      .eq("id", item.id)
      .select("id")
      .maybeSingle();

    setConfirming(null);

    if (rowError || !deleted) {
      toast(rowError?.message ?? "Image was not deleted. Refresh and try again.", "error");
      return;
    }

    const { error: storageError } = await supabase.storage
      .from("article-images")
      .remove([item.storage_path]);
    if (storageError) {
      const { error: restoreError } = await supabase.from("media").insert({
        id: item.id,
        filename: item.filename,
        storage_path: item.storage_path,
        alt_text: item.alt_text,
        caption: item.caption,
        credit: item.credit,
        ...(item.createdAt ? { created_at: item.createdAt } : {}),
      });
      toast(
        restoreError
          ? "Storage cleanup failed and the library record could not be restored. The file may remain in Storage; inspect it before reuse."
          : "Storage cleanup failed. The image remains in the library; retry deletion later.",
        "error"
      );
      router.refresh();
      return;
    }

    toast("Deleted from library.", "success");
    router.refresh();
  }

  return (
    <div className="pj-media-wrap">
      <div className="pj-media-toolbar">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          hidden
          onChange={(event) => void handleFiles(event)}
        />

        <button
          type="button"
          className="btn-primary"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? "Uploading…" : "+ Upload images"}
        </button>

        <span className="pj-stats">{total} in library</span>
      </div>

      {items.length === 0 ? (
        <p className="pj-empty">
          The library is empty. Upload cover art and photographs here once, use them
          anywhere.
        </p>
      ) : (
        <div className="pj-media-grid">
          {items.map((item) => {
            const draft = draftFor(item);
            const dirty =
              draft.alt !== (item.alt_text ?? "") ||
              draft.caption !== (item.caption ?? "") ||
              draft.credit !== (item.credit ?? "");

            return (
              <article className="pj-media-card" key={item.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.publicUrl} alt={item.alt_text ?? item.filename} />

                <p className="pj-media-name" title={item.filename}>
                  {item.filename}
                </p>

                <label>
                  <span>Alt text</span>

                  <input
                    value={draft.alt}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [item.id]: { ...draftFor(item), alt: event.target.value },
                      }))
                    }
                  />
                </label>

                <label>
                  <span>Caption</span>

                  <input
                    value={draft.caption}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [item.id]: { ...draftFor(item), caption: event.target.value },
                      }))
                    }
                  />
                </label>

                <label>
                  <span>Credit</span>

                  <input
                    value={draft.credit}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [item.id]: { ...draftFor(item), credit: event.target.value },
                      }))
                    }
                  />
                </label>

                <div className="pj-media-actions">
                  <button
                    type="button"
                    className={dirty ? "btn-primary" : "btn-secondary"}
                    disabled={!dirty}
                    onClick={() => void saveMeta(item)}
                  >
                    Save
                  </button>

                  {confirming === item.id ? (
                    <>
                      <button
                        type="button"
                        className="btn-secondary danger"
                        onClick={() => void remove(item)}
                      >
                        Really delete
                      </button>

                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => setConfirming(null)}
                      >
                        Keep
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn-ghost danger-text"
                      onClick={() => setConfirming(item.id)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
