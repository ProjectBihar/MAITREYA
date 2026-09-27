export type EmailProvider = "resend" | "brevo";

export function getEmailProvider(): EmailProvider | null {
  const raw = process.env.EMAIL_PROVIDER?.trim().toLowerCase();

  if (raw === "resend" && process.env.RESEND_API_KEY) {
    return "resend";
  }

  if (raw === "brevo" && process.env.BREVO_API_KEY) {
    return "brevo";
  }

  if (process.env.RESEND_API_KEY) {
    return "resend";
  }

  if (process.env.BREVO_API_KEY) {
    return "brevo";
  }

  return null;
}

export function isNewsletterSendingEnabled(): boolean {
  return (
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) &&
    Boolean(process.env.NEWSLETTER_FROM) &&
    getEmailProvider() !== null
  );
}

export function newsletterFromAddress(): string {
  const from = process.env.NEWSLETTER_FROM?.trim();
  if (!from) {
    throw new Error(
      "NEWSLETTER_FROM is not configured. Until a custom domain exists, use: MAITREYA <onboarding@resend.dev>"
    );
  }
  return from;
}

export function newsletterPostalAddress(): string | null {
  const postal = process.env.NEWSLETTER_POSTAL_ADDRESS?.trim();
  return postal ? postal : null;
}
