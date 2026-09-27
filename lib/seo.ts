import { BASE_URL, SITE_NAME } from "./site";

/**
 * The house share card (the generated /opengraph-image).
 *
 * Next.js replaces, rather than deep-merges, a child's `openGraph` object. Any
 * route that declares its own `openGraph` therefore drops the layout's card and
 * ends up with NO preview image on most platforms. Every route that declares
 * `openGraph` must spread this in.
 */
export const SITE_CARD = {
  url: `${BASE_URL}/api/og/site`,
  width: 1200,
  height: 630,
  alt: `${SITE_NAME} — Ideas, evidence, and stories for Bihar`,
} as const;

/** `{Title} | MAITREYA` — the card title used on every platform. */
export function cardTitle(title: string): string {
  return `${title} | ${SITE_NAME}`;
}

/** Canonical URL for paginated listing pages (page 1 has no query string). */
export function listingCanonical(path: string, page: number): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const base = `${BASE_URL}${normalized}`;

  return page > 1 ? `${base}?page=${page}` : base;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
