import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/admin-api";
import {
  getEmailProvider,
  isNewsletterSendingEnabled,
} from "../../../../lib/newsletter/config";
import { BASE_URL } from "../../../../lib/site";

/**
 * GET /api/newsletter/status — admin-only config check (no secrets exposed).
 */
export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const provider = getEmailProvider();

  return NextResponse.json({
    sendingEnabled: isNewsletterSendingEnabled(),
    provider,
    hasServiceRoleKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    hasNewsletterFrom: Boolean(process.env.NEWSLETTER_FROM?.trim()),
    hasResendKey: Boolean(process.env.RESEND_API_KEY),
    hasBrevoKey: Boolean(process.env.BREVO_API_KEY),
    hasPostalAddress: Boolean(process.env.NEWSLETTER_POSTAL_ADDRESS?.trim()),
    hasCronSecret: Boolean(process.env.CRON_SECRET?.trim()),
    emailProviderEnv: process.env.EMAIL_PROVIDER ?? null,
    siteUrl: BASE_URL,
    resendNote:
      provider === "resend"
        ? "Free Resend: FROM must be onboarding@resend.dev until a domain is verified; TO may only be your Resend account email until then."
        : null,
  });
}
