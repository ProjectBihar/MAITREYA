import { BASE_URL, SITE_NAME } from "../site";
import { sendEmail } from "./send-email";
import { newsletterPostalAddress } from "./config";

export async function sendConfirmEmail(
  email: string,
  confirmToken: string
): Promise<boolean> {
  const confirmUrl = `${BASE_URL}/api/newsletter/confirm?token=${encodeURIComponent(
    confirmToken
  )}`;

  const subject = `Confirm your subscription to ${SITE_NAME}`;
  const postal = newsletterPostalAddress();

  const text = [
    `Thanks for subscribing to ${SITE_NAME}.`,
    "",
    "Confirm your email to receive new essays:",
    confirmUrl,
    "",
    "If you did not request this, you can ignore this message.",
    ...(postal ? ["", postal] : []),
  ].join("\n");

  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#f7f6f2;color:#1d1d1b;">
    <table role="presentation" cellspacing="0" cellpadding="0" width="100%" style="border-collapse:collapse;">
      <tr><td align="center" style="padding:38px 18px 48px;">
        <table role="presentation" cellspacing="0" cellpadding="0" width="100%" style="max-width:600px;border-collapse:collapse;background:#ffffff;">
          <tr><td style="padding:36px 38px 20px;border-bottom:1px solid #dddcd6;font-family:Georgia,serif;font-size:27px;letter-spacing:-0.04em;">MAITREYA</td></tr>
          <tr><td style="padding:42px 38px 44px;">
            <p style="margin:0 0 20px;font:11px Arial,sans-serif;letter-spacing:0.16em;text-transform:uppercase;color:#67645e;">The letter</p>
            <h1 style="margin:0 0 18px;font:normal 34px/1.14 Georgia,serif;letter-spacing:-0.025em;">Stay with MAITREYA.</h1>
            <p style="margin:0 0 30px;font:18px/1.55 Georgia,serif;color:#4d4a45;">Confirm your address to receive a thoughtful dispatch whenever a new piece is published.</p>
            <a href="${confirmUrl}" style="display:inline-block;padding:14px 22px;background:#1d1d1b;color:#ffffff;text-decoration:none;font:12px Arial,sans-serif;letter-spacing:0.09em;text-transform:uppercase;">Confirm subscription →</a>
          </td></tr>
          <tr><td style="padding:23px 38px 30px;border-top:1px solid #dddcd6;font:12px/1.6 Arial,sans-serif;color:#77736e;">If you did not request this, you can ignore this message.${postal ? `<br>${escapeHtml(postal)}` : ""}</td></tr>
        </table>
      </td></tr>
    </table>
  </body></html>`;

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
  },
  idempotencyKey: string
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
  const postal = newsletterPostalAddress();

  const text = [
    article.title,
    "",
    dek,
    "",
    `Read: ${articleUrl}`,
    "",
    `Unsubscribe: ${unsubscribeUrl}`,
    ...(postal ? ["", postal] : []),
  ].join("\n");

  const html = `<!doctype html>
    <html><body style="margin:0;padding:0;background:#f7f6f2;color:#1d1d1b;">
      <table role="presentation" cellspacing="0" cellpadding="0" width="100%" style="border-collapse:collapse;">
        <tr><td align="center" style="padding:38px 18px 48px;">
          <table role="presentation" cellspacing="0" cellpadding="0" width="100%" style="max-width:600px;border-collapse:collapse;background:#ffffff;">
            <tr><td style="padding:36px 38px 20px;border-bottom:1px solid #dddcd6;font-family:Georgia,serif;font-size:27px;letter-spacing:-0.04em;">MAITREYA</td></tr>
            <tr><td style="padding:42px 38px 44px;">
              <p style="margin:0 0 20px;font:11px Arial,sans-serif;letter-spacing:0.16em;text-transform:uppercase;color:#67645e;">A new piece from the journal</p>
              <h1 style="margin:0 0 18px;font:normal 34px/1.14 Georgia,serif;letter-spacing:-0.025em;">${escapeHtml(article.title)}</h1>
              <p style="margin:0 0 30px;font:18px/1.55 Georgia,serif;color:#4d4a45;">${escapeHtml(dek)}</p>
              <a href="${articleUrl}" style="display:inline-block;padding:14px 22px;background:#1d1d1b;color:#ffffff;text-decoration:none;font:12px Arial,sans-serif;letter-spacing:0.09em;text-transform:uppercase;">Read the article →</a>
            </td></tr>
            <tr><td style="padding:23px 38px 30px;border-top:1px solid #dddcd6;font:12px/1.6 Arial,sans-serif;color:#77736e;">
              You receive this letter because you subscribed to MAITREYA.<br>
              <a href="${unsubscribeUrl}" style="color:#55514b;">Unsubscribe</a>${postal ? `<br>${escapeHtml(postal)}` : ""}
            </td></tr>
          </table>
        </td></tr>
      </table>
    </body></html>`;

  return sendEmail({ to: email, subject, html, text, idempotencyKey, unsubscribeUrl });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
