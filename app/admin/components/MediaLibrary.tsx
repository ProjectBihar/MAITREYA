"use client";

import { useMemo, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";
import { uploadArticleImage } from "../../../lib/supabase/upload";
import { isMissingColumn } from "../../../lib/supabase/missing-column";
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

type Draft = { alt: string; caption: string; credit: string };

export default function MediaLibrary({ items, total }: { items: MediaItem[]; total: number }) {
  const router = useRouter();
  const supabase = createClient() as SupabaseClient;
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const allSelected = items.length > 0 && items.every((item) => selectedSet.has(item.id));

  function draftFor(item: MediaItem): Draft {
    return drafts[item.id] ?? { alt: item.alt_text ?? "", caption: item.caption ?? "", credit: item.credit ?? "" };
  }

  function toggle(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  function toggleAll() {
    setSelected(allSelected ? [] : items.map((item) => item.id));
  }

  async function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    setUploading(true);
    let ok = 0;
    for (const file of files) {
      if (!file.type.startsWith("image/") || !isAllowedImageUpload(file)) {
        toast(`Skipped ${file.name} — use JPG, PNG, WebP or GIF.`, "error");
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast(`Skipped ${file.name} — over 5 MB.`, "error");
        continue;
      }
      try {
        await uploadArticleImage(supabase, file, "library", { alt: file.name.replace(/\.[^.]+$/, "") });
        ok++;
      } catch (error) {
        toast(error instanceof Error ? error.message : `Failed: ${file.name}`, "error");
      }
    }
    setUploading(false);
    if (ok) {
      toast(`${ok} image${ok === 1 ? "" : "s"} added to the library.`, "success");
      router.refresh();
    }
  }

  async function saveMeta(item: MediaItem) {
    const draft = draftFor(item);
    const { data, error } = await supabase.from("media").update({
      alt_text: draft.alt.trim() || null,
      caption: draft.caption.trim() || null,
      credit: draft.credit.trim() || null,
    }).eq("id", item.id).select("id").maybeSingle();
    if (error || !data) {
      toast(error?.message ?? "No image metadata was changed. Refresh and retry.", "error");
      return;
    }
    toast("Image details saved.", "success");
    router.refresh();
  }

  async function usageFor(ids: string[]) {
    const wanted = new Set(ids);
    const uses = new Map(ids.map((id) => [id, 0]));
    const { data: covers, error: coverError } = await supabase.from("articles").select("cover_image_id").in("cover_image_id", ids);
    if (coverError) throw coverError;
    for (const row of (covers ?? []) as Array<{ cover_image_id: string | null }>) {
      if (row.cover_image_id && wanted.has(row.cover_image_id)) uses.set(row.cover_image_id, (uses.get(row.cover_image_id) ?? 0) + 1);
    }
    /*
     * The social image (migration 0023) is just as much in use as the cover —
     * the delete guard refuses on it — so the editor has to see that count
     * here too, or "0 references" would promise a deletion the database
     * will then reject. A missing og_image_id column means 0023 has not run
     * yet — and with no such column there can be no such reference.
     */
    const social = await supabase.from("articles").select("og_image_id").in("og_image_id", ids);
    if (social.error && !isMissingColumn(social.error)) throw social.error;
    for (const row of ((social.data ?? []) as Array<{ og_image_id: string | null }>)) {
      if (row.og_image_id && wanted.has(row.og_image_id)) uses.set(row.og_image_id, (uses.get(row.og_image_id) ?? 0) + 1);
    }
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await supabase.from("articles").select("content").range(offset, offset + 499);
      if (error) throw error;
      for (const row of (data ?? []) as Array<{ content: unknown }>) {
        const content = JSON.stringify(row.content);
        for (const id of ids) if (content.includes(id)) uses.set(id, (uses.get(id) ?? 0) + 1);
      }
      if (!data || data.length < 500) break;
    }
    return uses;
  }

  async function archiveSelected() {
    if (!selected.length || deleting) return;
    setDeleting(true);
    try {
      const uses = await usageFor(selected);
      const inUse = Array.from(uses.values()).reduce((sum, value) => sum + value, 0);
      if (inUse) {
        toast(`${inUse} article reference${inUse === 1 ? "" : "s"} found. Remove image references before deleting.`, "error");
        return;
      }
      const deletedIds = [...selected];
      const { data, error } = await supabase.from("media").update({ deleted_at: new Date().toISOString() }).in("id", deletedIds).is("deleted_at", null).select("id");
      if (error || !data?.length) {
        toast(error?.message ?? "Images were not deleted. Refresh and retry.", "error");
        return;
      }
      const count = data.length;
      setSelected([]);
      router.refresh();
      toast(`${count} image${count === 1 ? "" : "s"} deleted.`, "success", {
        actionLabel: "Undo",
        duration: 60_000,
        onAction: async () => {
          const { error: undoError } = await supabase.from("media").update({ deleted_at: null }).in("id", deletedIds);
          if (undoError) {
            toast("Could not restore the images. Refresh and try again.", "error");
            return;
          }
          toast(`${count} image${count === 1 ? "" : "s"} restored.`, "success");
          router.refresh();
        },
      });
    } catch {
      toast("Could not verify image usage. Nothing was deleted.", "error");
    } finally {
      setConfirming(false);
      setDeleting(false);
    }
  }

  return (
    <div className="pj-media-wrap">
      <div className="pj-media-toolbar">
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={(event) => void handleFiles(event)} />
        <button type="button" className="btn-primary" onClick={() => fileRef.current?.click()} disabled={uploading}>
          {uploading ? "Uploading…" : "Upload images"}
        </button>
        <span className="pj-stats">{total} in library</span>
      </div>

      {items.length === 0 ? (
        <div className="pj-empty"><strong>No images yet.</strong><p>Upload cover art or photographs once, then use them wherever the journal needs them.</p></div>
      ) : (
        <>
          <div className="pj-media-selection" aria-label="Media selection">
            <label className="pj-check-label"><input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all images on this page" /> Select page</label>
            <span>{selected.length ? `${selected.length} selected` : "Select images to manage them together"}</span>
            {selected.length > 0 && <div className="pj-media-bulk">
              <button type="button" className="btn-ghost" onClick={() => setSelected([])}>Clear</button>
              <button type="button" className="btn-danger" onClick={() => setConfirming(true)}>Delete selected</button>
            </div>}
          </div>

          {confirming && <div className="pj-dialog-backdrop" role="presentation">
            <section className="pj-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-media-title">
              <p className="admin-eyebrow">MEDIA LIBRARY</p>
              <h2 id="delete-media-title">Delete {selected.length} image{selected.length === 1 ? "" : "s"}?</h2>
              <p>They will be removed from the library but kept recoverable for one minute. Images in use cannot be deleted.</p>
              <div className="pj-dialog-actions">
                <button type="button" className="btn-secondary" onClick={() => setConfirming(false)} disabled={deleting}>Keep images</button>
                <button type="button" className="btn-danger" onClick={() => void archiveSelected()} disabled={deleting}>{deleting ? "Checking…" : "Delete images"}</button>
              </div>
            </section>
          </div>}

          <div className="pj-media-grid">
            {items.map((item) => {
              const draft = draftFor(item);
              const dirty = draft.alt !== (item.alt_text ?? "") || draft.caption !== (item.caption ?? "") || draft.credit !== (item.credit ?? "");
              return <article className={`pj-media-card${selectedSet.has(item.id) ? " is-selected" : ""}`} key={item.id}>
                <label className="pj-media-select"><input type="checkbox" checked={selectedSet.has(item.id)} onChange={() => toggle(item.id)} aria-label={`Select ${item.filename}`} /></label>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.publicUrl} alt={item.alt_text ?? item.filename} />
                <div className="pj-media-card-body">
                  <p className="pj-media-name" title={item.filename}>{item.filename}</p>
                  <p className="pj-media-caption">{item.caption || item.credit || "No caption or credit yet"}</p>
                  <details className="pj-media-details">
                    <summary>Image details <span>{dirty ? "Unsaved edits" : "Edit"}</span></summary>
                    <div className="pj-media-fields">
                      <label><span>Alt text</span><input value={draft.alt} onChange={(event) => setDrafts((current) => ({ ...current, [item.id]: { ...draftFor(item), alt: event.target.value } }))} /></label>
                      <label><span>Caption</span><input value={draft.caption} onChange={(event) => setDrafts((current) => ({ ...current, [item.id]: { ...draftFor(item), caption: event.target.value } }))} /></label>
                      <label><span>Credit / source</span><input value={draft.credit} onChange={(event) => setDrafts((current) => ({ ...current, [item.id]: { ...draftFor(item), credit: event.target.value } }))} /></label>
                      <div className="pj-media-actions"><button type="button" className="btn-primary" disabled={!dirty} onClick={() => void saveMeta(item)}>Save details</button></div>
                    </div>
                  </details>
                </div>
              </article>;
            })}
          </div>
        </>
      )}
    </div>
  );
}
