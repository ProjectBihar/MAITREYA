/**
 * Canonical public origin — single source for metadata, JSON-LD, share links.
 *
 * Set NEXT_PUBLIC_SITE_URL in Vercel (and .env.local for dev):
 *   Production: https://maitreya.projectbihar.org  (no trailing slash)
 *   Local:      http://localhost:3000
 *
 * Do not hardcode a domain you do not own. If this is unset in production,
 * the build fails so canonical/OG URLs cannot silently point at the wrong host.
 */

function normalizeSiteUrl(value: string): string {
  return value.trim().replace(/\/$/, "");
}

const configured = process.env.NEXT_PUBLIC_SITE_URL
  ? normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL)
  : null;

export const PRODUCTION_SITE_URL = "https://maitreya.projectbihar.org";

if (process.env.NODE_ENV === "production" && configured !== PRODUCTION_SITE_URL) {
  throw new Error(
    `NEXT_PUBLIC_SITE_URL must be ${PRODUCTION_SITE_URL} in production.`
  );
}

export const BASE_URL =
  process.env.NODE_ENV === "production"
    ? PRODUCTION_SITE_URL
    : configured ?? "http://localhost:3000";

/** Site display name (D-24 branding). */
export const SITE_NAME = "MAITREYA";
