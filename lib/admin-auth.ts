/** The email list is only the recipient list for contact messages. */

export function parseAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/** Shared authorization rule for pages, APIs, and Supabase policies. */
export function isMaitreyaAdmin(
  user: { app_metadata?: Record<string, unknown> | null } | null | undefined
): boolean {
  return user?.app_metadata?.maitreya_admin === true;
}
