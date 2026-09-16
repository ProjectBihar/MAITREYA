import { createServiceClient } from "../supabase/service";
import { isNewsletterSendingEnabled } from "./config";
import { sendArticleNotification } from "./templates";

type ArticleRow = {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  meta_description: string | null;
  status: string;
};

/**
 * Send one notification per article to all confirmed subscribers.
 * Idempotent via newsletter_article_sends.
 */
export async function notifyArticlePublished(articleId: string): Promise<{
  sent: number;
  failed: number;
  skipped: boolean;
}> {
  if (!isNewsletterSendingEnabled()) {
    console.error("notifyArticlePublished: newsletter delivery is not configured");
    return { sent: 0, failed: 1, skipped: false };
  }

  const supabase = createServiceClient();
  if (!supabase) {
    return { sent: 0, failed: 1, skipped: false };
  }

  const { data: article, error: articleError } = await supabase
    .from("articles")
    .select("id, title, slug, subtitle, meta_description, status")
    .eq("id", articleId)
    .single();

  if (articleError || !article) {
    console.error("notifyArticlePublished: article not found", articleError);
    return { sent: 0, failed: 1, skipped: false };
  }

  const row = article as ArticleRow;
  if (row.status !== "published") {
    return { sent: 0, failed: 0, skipped: true };
  }

  const { data: claim, error: claimError } = await supabase.rpc(
    "claim_newsletter_article_send",
    { p_article_id: articleId }
  );

  if (claimError) {
    console.error("notifyArticlePublished: claim failed", claimError);
    return { sent: 0, failed: 1, skipped: false };
  }

  if (claim !== "claimed") {
    return { sent: 0, failed: 0, skipped: true };
  }

  const { count: subscriberCount, error: countError } = await supabase
    .from("newsletter_subscribers")
    .select("id", { count: "exact", head: true })
    .eq("status", "confirmed")
    .not("unsubscribe_token", "is", null);

  if (countError || (subscriberCount ?? 0) > 1000) {
    const reason = countError?.message ?? "Recipient list exceeds the current 1,000-person delivery batch. No email was sent.";
    await supabase.from("newsletter_article_sends")
      .update({ status: "failed", last_error: reason })
      .eq("article_id", articleId);
    return { sent: 0, failed: 1, skipped: false };
  }

  const { data: subscribers, error: subError } = await supabase
    .from("newsletter_subscribers")
    .select("id, email, unsubscribe_token")
    .eq("status", "confirmed")
    .not("unsubscribe_token", "is", null)
    .limit(1000);

  if (subError) {
    await supabase
      .from("newsletter_article_sends")
      .update({ status: "failed", last_error: subError.message })
      .eq("article_id", articleId);
    return { sent: 0, failed: 1, skipped: false };
  }

  if (!subscribers?.length) {
    const completedAt = new Date().toISOString();
    await supabase
      .from("newsletter_article_sends")
      .update({
        status: "completed",
        sent_at: completedAt,
        completed_at: completedAt,
        sent_count: 0,
        failed_count: 0,
      })
      .eq("article_id", articleId);
    return { sent: 0, failed: 0, skipped: false };
  }

  const { data: delivered, error: deliveredError } = await supabase
    .from("newsletter_deliveries")
    .select("subscriber_id, status, attempt_count")
    .eq("article_id", articleId)
    .limit(1000);

  if (deliveredError) {
    await supabase
      .from("newsletter_article_sends")
      .update({ status: "failed", last_error: deliveredError.message })
      .eq("article_id", articleId);
    return { sent: 0, failed: 1, skipped: false };
  }

  const deliveryRecords = new Map(
    ((delivered ?? []) as Array<{
      subscriber_id: string;
      status: string;
      attempt_count: number;
    }>).map((delivery) => [delivery.subscriber_id, delivery])
  );
  const alreadySent = new Set(
    Array.from(deliveryRecords.values())
      .filter((delivery) => delivery.status === "sent")
      .map((delivery) => delivery.subscriber_id)
  );

  let sent = 0;
  let failed = 0;

  for (const sub of subscribers) {
    const subscriberId = sub.id as string;
    if (alreadySent.has(subscriberId)) continue;

    const token = sub.unsubscribe_token as string;
    if (!token) continue;

    const attemptAt = new Date().toISOString();
    const { error: attemptError } = await supabase
      .from("newsletter_deliveries")
      .upsert(
        {
          article_id: articleId,
          subscriber_id: subscriberId,
          status: "processing",
          attempt_count: (deliveryRecords.get(subscriberId)?.attempt_count ?? 0) + 1,
          last_attempt_at: attemptAt,
          last_error: null,
        },
        { onConflict: "article_id,subscriber_id" }
      );

    if (attemptError) {
      failed += 1;
      console.error(
        "notifyArticlePublished: could not record delivery attempt",
        attemptError
      );
      continue;
    }

    let ok = false;
    try {
      ok = await sendArticleNotification(sub.email as string, token, {
        title: row.title,
        slug: row.slug,
        subtitle: row.subtitle,
        meta_description: row.meta_description,
      }, `maitreya-first-publication/${articleId}/${subscriberId}`);
    } catch (error) {
      console.error("notifyArticlePublished: provider request failed", error);
    }

    if (ok) {
      const { error: receiptError } = await supabase
        .from("newsletter_deliveries")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
          last_error: null,
        })
        .eq("article_id", articleId)
        .eq("subscriber_id", subscriberId);
      if (receiptError) {
        failed += 1;
        console.error("notifyArticlePublished: provider accepted, receipt failed", receiptError);
      } else {
        sent += 1;
      }
    } else {
      failed += 1;
      const { error: failureReceiptError } = await supabase
        .from("newsletter_deliveries")
        .update({
          status: "failed",
          last_error: "Provider rejected the delivery.",
        })
        .eq("article_id", articleId)
        .eq("subscriber_id", subscriberId);
      if (failureReceiptError) {
        console.error("notifyArticlePublished: failed receipt update", failureReceiptError);
      }
    }
  }

  const completedAt = new Date().toISOString();
  const { error: completionError } = await supabase
    .from("newsletter_article_sends")
    .update({
      status: failed > 0 ? "failed" : "completed",
      sent_at: failed > 0 ? null : completedAt,
      completed_at: failed > 0 ? null : completedAt,
      sent_count: sent + alreadySent.size,
      failed_count: failed,
      last_error: failed > 0 ? `${failed} delivery attempt(s) failed.` : null,
    })
    .eq("article_id", articleId);

  if (completionError) {
    console.error("notifyArticlePublished: completion failed", completionError);
    return { sent, failed: failed + 1, skipped: false };
  }

  return { sent, failed, skipped: false };
}
