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
  skipped: boolean;
}> {
  if (!isNewsletterSendingEnabled()) {
    return { sent: 0, skipped: true };
  }

  const supabase = createServiceClient();
  if (!supabase) {
    return { sent: 0, skipped: true };
  }

  const { data: article, error: articleError } = await supabase
    .from("articles")
    .select("id, title, slug, subtitle, meta_description, status")
    .eq("id", articleId)
    .single();

  if (articleError || !article) {
    console.error("notifyArticlePublished: article not found", articleError);
    return { sent: 0, skipped: true };
  }

  const row = article as ArticleRow;
  if (row.status !== "published") {
    return { sent: 0, skipped: true };
  }

  const { error: lockError } = await supabase
    .from("newsletter_article_sends")
    .insert({ article_id: articleId });

  if (lockError) {
    if (lockError.code === "23505") {
      return { sent: 0, skipped: true };
    }
    console.error("notifyArticlePublished: lock failed", lockError);
    return { sent: 0, skipped: true };
  }

  const { data: subscribers, error: subError } = await supabase
    .from("newsletter_subscribers")
    .select("email, unsubscribe_token")
    .eq("status", "confirmed")
    .not("unsubscribe_token", "is", null);

  if (subError || !subscribers?.length) {
    return { sent: 0, skipped: false };
  }

  let sent = 0;

  for (const sub of subscribers) {
    const token = sub.unsubscribe_token as string;
    if (!token) continue;

    const ok = await sendArticleNotification(sub.email as string, token, {
      title: row.title,
      slug: row.slug,
      subtitle: row.subtitle,
      meta_description: row.meta_description,
    });

    if (ok) sent += 1;
  }

  return { sent, skipped: false };
}
