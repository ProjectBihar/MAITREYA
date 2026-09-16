"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "../../../lib/supabase/client";
import type { Article } from "../../../lib/types";
import { revalidateArticle } from "../../../lib/revalidate-client";
import { toast } from "./Toasts";

/**
 * Row-level editorial actions. Destructive steps use a two-click
 * inline confirm — no native dialogs.
 */
async function triggerPublishNotify(articleId: string) {
  try {
    const response = await fetch("/api/newsletter/notify-published", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articleId }),
      credentials: "include",
    });
    return response.ok;
  } catch {
    return false;
  }
}

export default function ArticleRowActions({ row }: { row: Article }) {
  const router = useRouter();
  const supabase = createClient() as SupabaseClient;

  const [confirming, setConfirming] = useState<"delete" | "publish" | "unpublish" | null>(null);
  const [busy, setBusy] = useState(false);

  async function togglePublish() {
    const publishing = row.status !== "published";

    setBusy(true);

    const payload: Record<string, unknown> = {
      status: publishing ? "published" : "draft",
      publish_at: null,
    };

    if (publishing && !row.published_at) {
      payload.published_at = new Date().toISOString();
    }

    if (!publishing) {
      payload.featured = false;
      payload.editorial_order = 0;
    }

    const { data: snapshotSource, error: sourceError } = publishing
      ? await supabase
          .from("articles")
          .select("title, subtitle, content")
          .eq("id", row.id)
          .single()
      : { data: null, error: null };

    if (sourceError) {
      setBusy(false);
      toast(sourceError.message, "error");
      return;
    }

    const { error } = await supabase
      .from("articles")
      .update(payload)
      .eq("id", row.id);

    if (error) {
      setBusy(false);
      toast(error.message, "error");
      return;
    }

    if (publishing && snapshotSource) {
      const { error: revisionError } = await supabase
        .from("article_revisions")
        .insert({
          article_id: row.id,
          title: snapshotSource.title,
          subtitle: snapshotSource.subtitle,
          content: snapshotSource.content,
          origin: "publish",
        });

      if (revisionError) {
        toast("Published, but the safety snapshot failed.", "error");
      }
    }

    toast(publishing ? "Published." : "Unpublished — back to draft.", "success");
    setConfirming(null);
    revalidateArticle(row.slug);

    if (publishing && !row.published_at) {
      const notified = await triggerPublishNotify(row.id);
      if (!notified) {
        toast("Published. Newsletter delivery is queued for retry.", "info");
      }
    }

    setBusy(false);
    router.refresh();
  }

  async function duplicate() {
    setBusy(true);

    const { data: source, error: fetchError } = await supabase
      .from("articles")
      .select(
        "title, subtitle, author_id, category_id, cover_image_id, content, format"
      )
      .eq("id", row.id)
      .single();

    if (fetchError || !source) {
      setBusy(false);
      toast(fetchError?.message ?? "Could not read the original.", "error");
      return;
    }

    let copySlug = `${row.slug}-copy`;
    let attempt = 2;

    // Ensure slug uniqueness with bounded retries.
    for (; attempt <= 6; attempt++) {
      const { data: existing } = await supabase
        .from("articles")
        .select("id")
        .eq("slug", copySlug)
        .maybeSingle();

      if (!existing) break;

      copySlug = `${row.slug}-copy-${attempt}`;
    }

    const { data: created, error: insertError } = await supabase
      .from("articles")
      .insert({
        title: `${source.title} (copy)`,
        subtitle: source.subtitle,
        slug: copySlug,
        author_id: source.author_id,
        category_id: source.category_id,
        cover_image_id: source.cover_image_id,
        content: source.content,
        format: source.format ?? "essay",
        status: "draft",
        featured: false,
        editorial_order: 0,
        published_at: null,
      })
      .select("slug")
      .single();

    setBusy(false);

    if (insertError || !created) {
      toast(insertError?.message ?? "Could not duplicate.", "error");
      return;
    }

    toast(`Duplicated → /admin/edit/${created.slug}`, "success");
    router.push(`/admin/edit/${created.slug}`);
  }

  async function remove() {
    setBusy(true);

    const { error } = await supabase
      .from("articles")
      .delete()
      .eq("id", row.id);

    setBusy(false);
    setConfirming(null);

    if (error) {
      toast(error.message, "error");
      return;
    }

    toast("Article deleted.", "success");
    revalidateArticle(row.slug);
    router.refresh();
  }

  return (
    <div className="pj-row-actions">
      {confirming === "publish" || confirming === "unpublish" ? (
        <>
          <button type="button" className="pj-chip-btn" onClick={() => void togglePublish()} disabled={busy}>
            Confirm {confirming}
          </button>
          <button type="button" className="pj-chip-btn" onClick={() => setConfirming(null)} disabled={busy}>
            Keep current state
          </button>
          {confirming === "publish" && !row.published_at && (
            <span className="pj-row-action-note">First publication sends the letter.</span>
          )}
        </>
      ) : (
        <button
          type="button"
          className="pj-chip-btn"
          onClick={() => setConfirming(row.status === "published" ? "unpublish" : "publish")}
          disabled={busy}
        >
          {row.status === "published" ? "Unpublish" : "Publish"}
        </button>
      )}

      <button
        type="button"
        className="pj-chip-btn"
        onClick={() => void duplicate()}
        disabled={busy}
      >
        Duplicate
      </button>

      {confirming === "delete" ? (
        <>
          <button
            type="button"
            className="pj-chip-btn danger"
            onClick={() => void remove()}
            disabled={busy}
          >
            Confirm delete
          </button>

          <button
            type="button"
            className="pj-chip-btn"
            onClick={() => setConfirming(null)}
          >
            Keep
          </button>
        </>
      ) : (
        <button
          type="button"
          className="pj-chip-btn danger-ghost"
          onClick={() => setConfirming("delete")}
          disabled={busy}
        >
          Delete
        </button>
      )}
    </div>
  );
}
