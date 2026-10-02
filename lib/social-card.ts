import { formatArticleLabel } from "./article-format";
import { BASE_URL } from "./site";

/*
 * The social (Open Graph) card — shared rules.
 *
 * Three callers resolve a card through this module so they cannot drift apart:
 *
 *   - /api/og/[slug]      the image scrapers actually fetch
 *   - the admin section   the live preview and what gets written to the row
 *   - the article page    the versioned og:image / twitter:image URL
 *
 * Everything here is data and pure functions: no React, no Supabase, no
 * rendering. That keeps it importable from the edge route, the browser and
 * Node alike, which is exactly what "one source of truth" needs to mean.
 *
 * Phase 1 scope: an editor may override the headline, the description and the
 * image, choose which part of that image survives the crop, and pick one of
 * three text alignments. Nothing else — no templates, colours, type controls
 * or free positioning.
 */

/* ------------------------------------------------------------------ *
 * Alignment
 * ------------------------------------------------------------------ */

export const OG_ALIGNMENTS = ["left", "center", "right"] as const;

export type OgAlign = (typeof OG_ALIGNMENTS)[number];

/**
 * The house alignment.
 *
 * MAITREYA's card has always hung its kicker, headline and pill from the left
 * edge, so "left" is what an untouched article renders — and what "Reset to
 * automatic" restores. Keep this in step with <OgCard>'s default prop.
 */
export const DEFAULT_OG_ALIGN: OgAlign = "left";

export function isOgAlign(value: unknown): value is OgAlign {
  return (
    typeof value === "string" &&
    (OG_ALIGNMENTS as readonly string[]).includes(value)
  );
}

/** Anything unexpected in the database falls back to the house alignment. */
export function normaliseOgAlign(value: unknown): OgAlign {
  return isOgAlign(value) ? value : DEFAULT_OG_ALIGN;
}

/* ------------------------------------------------------------------ *
 * Focal point (which part of the image survives `object-fit: cover`)
 * ------------------------------------------------------------------ */

export const DEFAULT_OG_FOCAL_X = 50;
export const DEFAULT_OG_FOCAL_Y = 50;

export type OgFocal = { x: number; y: number };

/**
 * The 3 x 3 selector, read top-left to bottom-right.
 *
 * Coordinates are normalised percentages — left/centre/right is 0/50/100 and
 * so is top/centre/bottom — so the database stores two small integers and the
 * renderer can hand them straight to `objectPosition`. Editors never see the
 * numbers; they see these names.
 */
export const OG_FOCAL_CELLS: ReadonlyArray<OgFocal & { label: string }> = [
  { label: "Top left", x: 0, y: 0 },
  { label: "Top centre", x: 50, y: 0 },
  { label: "Top right", x: 100, y: 0 },
  { label: "Centre left", x: 0, y: 50 },
  { label: "Centre", x: 50, y: 50 },
  { label: "Centre right", x: 100, y: 50 },
  { label: "Bottom left", x: 0, y: 100 },
  { label: "Bottom centre", x: 50, y: 100 },
  { label: "Bottom right", x: 100, y: 100 },
];

/** Clamp whatever the column holds into a usable 0–100 percentage. */
export function normaliseOgFocal(x: unknown, y: unknown): OgFocal {
  const clamp = (value: unknown, fallback: number): number => {
    const parsed = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(100, Math.max(0, Math.round(parsed)));
  };

  return {
    x: clamp(x, DEFAULT_OG_FOCAL_X),
    y: clamp(y, DEFAULT_OG_FOCAL_Y),
  };
}

/**
 * The value handed to the renderer, e.g. `"0% 100%"`.
 *
 * `background-size: cover` keeps doing the cropping; this says which part
 * survives it. It is handed over as a percentage rather than as a position
 * keyword on purpose: the edge renderer parses keywords but then discards
 * them, so every focal cell would render as the same picture while the
 * editor's preview — real CSS — moved. A percentage is resolved by both
 * sides, and the tile repeats so neither can leave a gap in the panel.
 */
export function ogObjectPosition(focal: OgFocal): string {
  return `${focal.x}% ${focal.y}%`;
}

/* ------------------------------------------------------------------ *
 * Inheritance — an empty override always means "use the article"
 * ------------------------------------------------------------------ */

/**
 * Blank overrides are normalised to `null` on the way in and treated as
 * absent on the way out, so the article's own headline/standfirst are never
 * silently copied into the override columns.
 */
export function trimOrNull(value: string | null | undefined): string | null {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed ? trimmed : null;
}

/** `og_title ?? article.title` */
export function resolveOgTitle(
  ogTitle: string | null | undefined,
  articleTitle: string
): string {
  return trimOrNull(ogTitle) ?? articleTitle;
}

/** `og_description ?? article.subtitle` */
export function resolveOgDescription(
  ogDescription: string | null | undefined,
  subtitle: string | null | undefined
): string | null {
  return trimOrNull(ogDescription) ?? trimOrNull(subtitle);
}

/** custom social image -> article cover -> none (the text-only card) */
export function resolveOgImageId(
  ogImageId: string | null | undefined,
  coverImageId: string | null | undefined
): string | null {
  return trimOrNull(ogImageId) ?? trimOrNull(coverImageId);
}

/**
 * "ESSAY · PUBLIC LIFE" — the small caps line above the headline.
 * Shared so the preview and the edge renderer build it identically.
 */
export function ogKicker(
  format: string | null | undefined,
  sectionName?: string | null
): string {
  const label = formatArticleLabel(format).toUpperCase();
  const section = typeof sectionName === "string" ? sectionName.trim() : "";
  return section ? `${label} · ${section.toUpperCase()}` : label;
}

/* ------------------------------------------------------------------ *
 * Cache-busting
 * ------------------------------------------------------------------ */

/**
 * The card's version, as a stable string derived from `og_updated_at`.
 *
 * Scrapers cache an OG image for the life of its URL, so a changed card needs
 * a changed URL. A timestamp is used rather than a random value precisely
 * because it does not move: the URL stays identical until something that
 * affects the card actually changes, then the database trigger bumps
 * `og_updated_at` and every platform refetches.
 *
 * Returns `null` (and therefore no query string) when there is no stamp yet —
 * an article that has never been touched keeps the exact URL it has today.
 */
export function ogVersion(updatedAt: string | null | undefined): string | null {
  const ms = typeof updatedAt === "string" ? Date.parse(updatedAt) : NaN;
  return Number.isFinite(ms) && ms > 0 ? String(ms) : null;
}

/** `/api/og/{slug}`, plus `?v=` once the card has a version. */
export function ogCardUrl(
  slug: string,
  updatedAt?: string | null
): string {
  const base = `${BASE_URL}/api/og/${slug}`;
  const version = ogVersion(updatedAt);
  return version ? `${base}?v=${version}` : base;
}
