import { BASE_URL, SITE_NAME } from "../site";
import { sendEmail } from "./send-email";

export async function sendConfirmEmail(
  email: string,
  confirmToken: string
): Promise<boolean> {
  const confirmUrl = `${BASE_URL}/api/newsletter/confirm?token=${encodeURIComponent(
    confirmToken
  )}`;

  const subject = `Confirm your subscription to ${SITE_NAME}`;

  const text = [
    `Thanks for subscribing to ${SITE_NAME}.`,
    "",
    "Confirm your email to receive new essays:",
    confirmUrl,
    "",
    "If you did not request this, you can ignore this message.",
  ].join("\n");

  const html = `
    <p>Thanks for subscribing to <strong>${SITE_NAME}</strong>.</p>
    <p><a href="${confirmUrl}">Confirm your email</a> to receive new essays.</p>
    <p style="font-size:14px;color:#666;">If you did not request this, you can ignore this message.</p>
  `;

  return sendEmail({ to: email, subject, html, text });
}

export async function sendArticleNotification(
  email: string,
  unsubscribeToken: string,
  article: {
    title: string;
    slug: string;
    subtitle: string | null;
    meta_description: string | null;
  }
): Promise<boolean> {
  const articleUrl = `${BASE_URL}/journal/${article.slug}`;
  const unsubscribeUrl = `${BASE_URL}/api/newsletter/unsubscribe?token=${encodeURIComponent(
    unsubscribeToken
  )}`;

  const dek =
    article.meta_description?.trim() ||
    article.subtitle?.trim() ||
    "A new essay from MAITREYA.";

  const subject = `${article.title} — ${SITE_NAME}`;

  const text = [
    article.title,
    "",
    dek,
    "",
    `Read: ${articleUrl}`,
    "",
    `Unsubscribe: ${unsubscribeUrl}`,
  ].join("\n");

  const html = `
    <h1 style="font-size:22px;margin:0 0 12px;">${escapeHtml(article.title)}</h1>
    <p style="font-size:16px;line-height:1.5;margin:0 0 20px;">${escapeHtml(dek)}</p>
    <p><a href="${articleUrl}">Read on ${SITE_NAME}</a></p>
    <p style="font-size:12px;color:#888;margin-top:32px;">
      <a href="${unsubscribeUrl}">Unsubscribe</a>
    </p>
  `;

  return sendEmail({ to: email, subject, html, text });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
