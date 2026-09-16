import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createRequestSupabase, requireAdmin } from "../../../lib/admin-api";
import { notifyArticlePublished } from "../../../lib/newsletter/notify-publish";
import { createServiceClient } from "../../../lib/supabase/service";

/*
 * POST /api/publish-due
 *
 * Lazy-eval scheduler (₹0 cron-free, D-22): promotes draft articles
 * whose publish_at has passed to published. Fired by the admin shell
 * on load and after saves — the founder's own visits are the clock.
 *
 * Public pages never mutate; only this admin-gated endpoint does.
 */

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const supabase = createRequestSupabase(request);
  const now = new Date().toISOString();

  const { data: due, error } = await supabase
    .from("articles")
    .select("id, slug, title, subtitle, content")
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
    };

    const { error: upErr } = await supabase
      .from("articles")
      .update({
        status: "published",
        published_at: now,
        publish_at: null,
      })
      .eq("id", r.id);

    if (upErr) continue;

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

  return NextResponse.json({
    promoted: promotedSlugs.length,
    slugs: promotedSlugs,
    retried,
    newsletter: { sent: newsletterSent, failed: newsletterFailed },
  });
}
