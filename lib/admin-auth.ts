/**
 * Shared admin authorization (Phase 0 — fail-closed).
 *
 * Contract: /admin and admin-only API routes require a Supabase session
 * whose email is listed in ADMIN_EMAILS. If ADMIN_EMAILS is empty or unset,
 * nobody is authorized — there is no "graceful degrade" for production.
 *
 * Set ADMIN_EMAILS in .env.local (comma-separated) before signing in.
 * Also disable public sign-up in Supabase Dashboard → Authentication → Providers.
 */

export function parseAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmailConfigured(): boolean {
  return parseAdminEmails().length > 0;
}

/** True only when ADMIN_EMAILS is set and the user's email is on the list. */
export function isAllowlistedAdmin(
  user: { email?: string | null } | null | undefined
): boolean {
  if (!user?.email) {
    return false;
  }

  const adminEmails = parseAdminEmails();

  if (adminEmails.length === 0) {
    return false;
  }

  return adminEmails.includes(user.email.toLowerCase());
}
