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
    await fetch("/api/newsletter/notify-published", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articleId }),
      credentials: "include",
    });
  } catch {
    // silent
  }
}

export default function ArticleRowActions({ row }: { row: Article }) {
  const router = useRouter();
  const supabase = createClient() as SupabaseClient;

  const [confirming, setConfirming] = useState<"delete" | null>(null);
  const [busy, setBusy] = useState(false);

  async function togglePublish() {
    const publishing = row.status !== "published";

    setBusy(true);

    const payload: Record<string, unknown> = {
      status: publishing ? "published" : "draft",
    };

    if (publishing && !row.published_at) {
      payload.published_at = new Date().toISOString();
    }

    if (!publishing) {
      payload.featured = false;
      payload.editorial_order = 0;
    }

    const { error } = await supabase
      .from("articles")
      .update(payload)
      .eq("id", row.id);

    setBusy(false);

    if (error) {
      toast(error.message, "error");
      return;
    }

    toast(publishing ? "Published." : "Unpublished — back to draft.", "success");
    revalidateArticle(row.slug);

    if (publishing && !row.published_at) {
      void triggerPublishNotify(row.id);
    }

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
      <button
        type="button"
        className="pj-chip-btn"
        onClick={() => void togglePublish()}
        disabled={busy}
      >
        {row.status === "published" ? "Unpublish" : "Publish"}
      </button>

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
