import { getEmailProvider, newsletterFromAddress } from "./config";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  idempotencyKey?: string;
  unsubscribeUrl?: string;
};

export async function sendEmail(input: SendEmailInput): Promise<boolean> {
  const provider = getEmailProvider();
  if (!provider) {
    console.warn("Newsletter: no email provider configured — skipping send.");
    return false;
  }

  const from = newsletterFromAddress();

  try {
    if (provider === "resend") {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          ...(input.idempotencyKey ? { "Idempotency-Key": input.idempotencyKey } : {}),
        },
        body: JSON.stringify({
          from,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          text: input.text,
          ...(input.unsubscribeUrl
            ? { headers: { "List-Unsubscribe": `<${input.unsubscribeUrl}>` } }
            : {}),
          ...(input.replyTo ? { reply_to: input.replyTo } : {}),
        }),
        signal: AbortSignal.timeout(20000),
      });

      if (!res.ok) {
        const body = await res.text();
        console.error("Resend error:", res.status, body);
        return false;
      }

      return true;
    }

    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": process.env.BREVO_API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: parseFromAddress(from),
        to: [{ email: input.to }],
        subject: input.subject,
        htmlContent: input.html,
        textContent: input.text,
        ...(input.replyTo ? { replyTo: { email: input.replyTo } } : {}),
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (!res.ok) {
      console.error("Brevo error:", await res.text());
      return false;
    }

    return true;
  } catch (error) {
    console.error("Newsletter provider request failed:", error);
    return false;
  }
}

function parseFromAddress(from: string): { email: string; name?: string } {
  const match = from.match(/^(.+?)\s*<([^>]+)>$/);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }
  return { email: from };
}
