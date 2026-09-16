import { createHmac } from "crypto";

/** Daily, article-scoped token. Never stores or globally links a raw IP. */
export function hashViewerKey(
  ip: string,
  userAgent: string,
  articleSlug: string,
  day: string
): string | null {
  const secret = process.env.VIEW_HASH_SECRET?.trim();
  if (!secret) return null;

  return createHmac("sha256", secret)
    .update(`${day}\0${articleSlug}\0${ip.trim()}\0${userAgent.trim()}`)
    .digest("hex");
}
