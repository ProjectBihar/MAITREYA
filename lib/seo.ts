import { BASE_URL } from "./site";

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
