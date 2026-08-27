/** Returns a safe in-app path for post-login admin redirects. */
export function safeAdminNext(next: string | null | undefined): string {
  if (!next) return "/admin";

  const trimmed = next.trim();

  if (!trimmed.startsWith("/admin")) return "/admin";
  if (trimmed.startsWith("//") || trimmed.includes("\\")) return "/admin";
  if (trimmed.includes("@")) return "/admin";

  return trimmed;
}
