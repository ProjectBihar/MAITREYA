import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createRequestSupabase, requireAdmin } from "../../../lib/admin-api";
import { notifyArticlePublished } from "../../../lib/newsletter/notify-publish";
import { createServiceClient } from "../../../lib/supabase/service";
import { isMissingSchema } from "../../../lib/supabase/missing-column";
import { publicationProblem } from "../../../lib/publication-validation";

/*
 * POST /api/publish-due — admin session (the desk calls this on load/after saves).
 * GET /api/publish-due — scheduler (Vercel Cron or equivalent) with
 * `Authorization: Bearer $CRON_SECRET`. Either path promotes due drafts,
 * retries failed first-publication sends, and reconciles missed ones, so
 * publishing no longer depends on a founder having a tab open.
 */

type DueClient = SupabaseClient;

async function runPublishDue(supabase: DueClient) {
  const now = new Date().toISOString();

  const { data: due, error } = await supabase
    .from("articles")
    .select("id, slug, title, subtitle, content, author_id, category_id, cover_image_id")
    .eq("status", "draft")
    .not("publish_at", "is", null)
    .lte("publish_at", now)
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Pick up one previously failed first-publication send per admin visit.
  // The claim function and recipient receipts make this retry idempotent.
  const service = createServiceClient();
  const { data: retryRows } = service
    ? await service
        .from("newsletter_article_sends")
        .select("article_id")
        .eq("status", "failed")
        .order("started_at", { ascending: true })
        .limit(1)
    : { data: null };

  // Repair the small gap between an article write and the browser's
  // notification request (for example, closing the tab immediately after
  // publication). Historical published articles already received completed
  // marker rows in migration 0014, so this only considers new publications.
  let missingSendId: string | null = null;
  if (service) {
    const { data: published } = await service
      .from("articles")
      .select("id")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(1000);
    const ids = (published ?? []).map((article) => article.id as string);
    if (ids.length) {
      const { data: recorded, error: recordedError } = await service
        .from("newsletter_article_sends")
        .select("article_id")
        .in("article_id", ids);
      if (!recordedError) {
        const recordedIds = new Set((recorded ?? []).map((send) => send.article_id as string));
        missingSendId = ids.find((id) => !recordedIds.has(id)) ?? null;
      }
    }
  }

  const promotedSlugs: string[] = [];
  let newsletterSent = 0;
  let newsletterFailed = 0;

  for (const row of due ?? []) {
    const r = row as {
      id: string;
      slug: string;
      title: string;
      subtitle: string | null;
      content: unknown;
      author_id: string | null;
      category_id: string | null;
      cover_image_id: string | null;
    };

    const { data: cover, error: coverError } = r.cover_image_id
      ? await supabase.from("media").select("alt_text").eq("id", r.cover_image_id).single()
      : { data: null, error: null };
    if (coverError || publicationProblem({ ...r, cover_alt: cover?.alt_text ?? null })) {
      console.error("publish-due: editorial validation failed", r.id, coverError);
      continue;
    }

    const { data: changed, error: upErr } = await supabase
      .from("articles")
      .update({
        status: "published",
        published_at: now,
        publish_at: null,
      })
      .eq("id", r.id)
      .eq("status", "draft")
      .lte("publish_at", now)
      .select("id")
      .maybeSingle();

    if (upErr || !changed) continue;

    // Promote the English translation row alongside the scheduled article.
    const { error: transErr } = await supabase
      .from("article_translations")
      .update({
        status: "published",
        published_at: now,
      })
      .eq("article_id", r.id)
      .eq("locale", "en");
    if (transErr && !isMissingSchema(transErr)) {
      console.error("publish-due: translation promote failed", r.id, transErr);
    }

    // Snapshot the promoted state so scheduled publishes are restorable too.
    const { error: revisionError } = await supabase
      .from("article_revisions")
      .insert({
        article_id: r.id,
        title: r.title,
        subtitle: r.subtitle,
        content: r.content,
        origin: "publish",
      });

    if (revisionError) {
      console.error("publish-due: revision snapshot failed", revisionError);
    }

    promotedSlugs.push(r.slug);
    const notification = await notifyArticlePublished(r.id);
    newsletterSent += notification.sent;
    newsletterFailed += notification.failed;
  }

  if (promotedSlugs.length > 0) {
    for (const p of ["/", "/journal"]) {
      revalidatePath(p);
    }
    for (const slug of promotedSlugs.slice(0, 10)) {
      revalidatePath(`/journal/${slug}`);
    }
  }

  let retried = 0;
  for (const retry of retryRows ?? []) {
    const result = await notifyArticlePublished(retry.article_id as string);
    retried += 1;
    newsletterSent += result.sent;
    newsletterFailed += result.failed;
  }

  let reconciled = 0;
  if (missingSendId) {
    const result = await notifyArticlePublished(missingSendId);
    reconciled = 1;
    newsletterSent += result.sent;
    newsletterFailed += result.failed;
  }

  return NextResponse.json({
    promoted: promotedSlugs.length,
    slugs: promotedSlugs,
    retried,
    reconciled,
    newsletter: { sent: newsletterSent, failed: newsletterFailed },
  });
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  return runPublishDue(createRequestSupabase(request));
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const auth = request.headers.get("authorization");

  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const service = createServiceClient();
  if (!service) {
    return NextResponse.json(
      { error: "Scheduler is not configured yet." },
      { status: 503 }
    );
  }

  return runPublishDue(service);
}
