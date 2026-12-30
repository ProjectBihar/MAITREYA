"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "../../../lib/supabase/client";
import { isMissingSchema } from "../../../lib/supabase/missing-column";
import type { Article } from "../../../lib/types";
import { revalidateArticle } from "../../../lib/revalidate-client";
import { toast } from "./Toasts";
import { publicationProblem } from "../../../lib/publication-validation";

/**
 * Row-level editorial actions. Destructive steps use a two-click
 * inline confirm — no native dialogs.
 */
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

export default function ArticleRowActions({ row }: { row: Article }) {
  const router = useRouter();
  const supabase = createClient() as SupabaseClient;

  const [confirming, setConfirming] = useState<"delete" | "publish" | "unpublish" | null>(null);
  const [busy, setBusy] = useState(false);

  async function togglePublish() {
    const publishing = row.status !== "published";

    setBusy(true);

    const { data: source, error: sourceError } = await supabase
      .from("articles")
      .select("id, title, subtitle, slug, content, status, published_at, updated_at, author_id, category_id, cover_image_id")
      .eq("id", row.id)
      .single();

    if (sourceError || !source) {
      setBusy(false);
      toast(sourceError?.message ?? "Article no longer exists. Refresh the list.", "error");
      return;
    }
    if (source.status !== row.status) {
      setBusy(false);
      toast("This article changed in another tab. Refresh before changing its state.", "error");
      router.refresh();
      return;
    }

    if (publishing) {
      const { data: cover, error: coverError } = source.cover_image_id
        ? await supabase.from("media").select("alt_text").eq("id", source.cover_image_id).single()
        : { data: null, error: null };
      if (coverError) {
        setBusy(false);
        toast("Could not verify the cover image. Publication was cancelled.", "error");
        return;
      }
      const problem = publicationProblem({
        ...source,
        cover_alt: cover?.alt_text ?? null,
      });
      if (problem) {
        setBusy(false);
        toast(problem, "error");
        return;
      }
    }

    const payload: Record<string, unknown> = {
      status: publishing ? "published" : "draft",
      publish_at: null,
    };

    if (publishing && !source.published_at) {
      payload.published_at = new Date().toISOString();
    }

    if (!publishing) {
      payload.featured = false;
      payload.editorial_order = 0;
    }

    const { data: changed, error } = await supabase
      .from("articles")
      .update(payload)
      .eq("id", row.id)
      .eq("status", source.status)
      .eq("updated_at", source.updated_at)
      .select("id")
      .maybeSingle();

    if (error || !changed) {
      setBusy(false);
      toast(error?.message ?? "No article was changed. Refresh and try again.", "error");
      return;
    }

    // Keep the English article_translations row aligned with articles.status.
    const transPayload: Record<string, unknown> = {
      status: publishing ? "published" : "draft",
    };
    if (publishing && !source.published_at && payload.published_at) {
      transPayload.published_at = payload.published_at;
    }
    const { error: transError } = await supabase
      .from("article_translations")
      .update(transPayload)
      .eq("article_id", row.id)
      .eq("locale", "en");
    if (transError && !isMissingSchema(transError)) {
      console.error("Failed to sync English translation status:", transError.message);
    }

    if (publishing) {
      const { error: revisionError } = await supabase
        .from("article_revisions")
        .insert({
          article_id: row.id,
          title: source.title,
          subtitle: source.subtitle,
          content: source.content,
          origin: "publish",
        });

      if (revisionError) {
        toast("Published, but the safety snapshot failed.", "error");
      }
    }

    toast(publishing ? "Published." : "Unpublished — back to draft.", "success");
    setConfirming(null);
    revalidateArticle(row.slug);

    if (publishing && !source.published_at) {
      const notified = await triggerPublishNotify(row.id);
      if (!notified.ok) {
        toast("Published, but the publication email needs attention. Check delivery configuration and retry from the Articles desk.", "error");
      } else if (!notified.skipped && notified.sent > 0) {
        toast(`Letter sent to ${notified.sent} subscriber${notified.sent === 1 ? "" : "s"}.`, "success");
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
      .select("id, slug")
      .single();

    if (created && !insertError) {
      const { error: transInsertError } = await supabase
        .from("article_translations")
        .upsert(
          {
            article_id: created.id,
            locale: "en",
            title: `${source.title} (copy)`,
            summary: source.subtitle,
            body: source.content,
            pull_quotes: [],
            status: "draft",
          },
          { onConflict: "article_id,locale" }
        );
      if (transInsertError && !isMissingSchema(transInsertError)) {
        console.error("Failed to duplicate English translation:", transInsertError.message);
      }
    }

    setBusy(false);

    if (insertError || !created) {
      toast(insertError?.message ?? "Could not duplicate.", "error");
      return;
    }

    toast(`Duplicated → /admin/edit/${created.slug}`, "success");
    router.push(`/admin/edit/${created.slug}`);
  }

  async function retryNewsletter() {
    setBusy(true);
    try {
      const response = await fetch("/api/newsletter/notify-published", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId: row.id }),
        credentials: "include",
      });
      const result = (await response.json()) as {
        sent?: number;
        failed?: number;
        skipped?: boolean;
      };
      if (!response.ok) {
        toast("Publication email is still failing. Check the sending provider and retry later.", "error");
      } else if (result.skipped) {
        toast("This publication email is already complete or being processed.", "info");
      } else {
        toast(`Publication email delivered to ${result.sent ?? 0} subscriber${result.sent === 1 ? "" : "s"}.`, "success");
      }
    } catch {
      toast("Could not reach the newsletter service. Retry when connected.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);

    const { data: deleted, error } = await supabase
      .from("articles")
      .delete()
      .eq("id", row.id)
      .select("id")
      .maybeSingle();

    setBusy(false);
    setConfirming(null);

    if (error || !deleted) {
      toast(error?.message ?? "No article was deleted. Refresh and try again.", "error");
      return;
    }

    toast("Article deleted.", "success");
    revalidateArticle(row.slug);
    router.refresh();
  }

  return (
    <div className="pj-row-actions">
      <Link className="pj-chip-btn pj-row-preview" href={`/admin/preview/${row.id}`}>
        Preview
      </Link>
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

      <details className="pj-row-more">
        <summary className="pj-chip-btn">More <svg className="chev" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></summary>
        <div className="pj-row-more-panel">
          <button
            type="button"
            className="pj-chip-btn"
            onClick={() => void duplicate()}
            disabled={busy}
          >
            Duplicate as draft
          </button>
          {row.status === "published" && (
            <button type="button" className="pj-chip-btn" onClick={() => void retryNewsletter()} disabled={busy}>
              Check / retry letter
            </button>
          )}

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
              Delete article…
            </button>
          )}
        </div>
      </details>
    </div>
  );
}
