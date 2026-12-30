import { formatArticleLabel } from "./article-format";
import { BASE_URL } from "./site";

/*
 * The social (Open Graph) card — shared rules.
 */

export const OG_ALIGNMENTS = ["left", "center", "right"] as const;

export type OgAlign = (typeof OG_ALIGNMENTS)[number];

export const DEFAULT_OG_ALIGN: OgAlign = "left";

export function isOgAlign(value: unknown): value is OgAlign {
  return (
    typeof value === "string" &&
    (OG_ALIGNMENTS as readonly string[]).includes(value)
  );
}

export function normaliseOgAlign(value: unknown): OgAlign {
  return isOgAlign(value) ? value : DEFAULT_OG_ALIGN;
}

export const DEFAULT_OG_FOCAL_X = 50;
export const DEFAULT_OG_FOCAL_Y = 50;

export type OgFocal = { x: number; y: number };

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

export function ogObjectPosition(focal: OgFocal): string {
  return `${focal.x}% ${focal.y}%`;
}

export function trimOrNull(value: string | null | undefined): string | null {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed ? trimmed : null;
}

export function resolveOgTitle(
  ogTitle: string | null | undefined,
  articleTitle: string
): string {
  return trimOrNull(ogTitle) ?? articleTitle;
}

export function resolveOgDescription(
  ogDescription: string | null | undefined,
  subtitle: string | null | undefined
): string | null {
  return trimOrNull(ogDescription) ?? trimOrNull(subtitle);
}

export function resolveOgImageId(
  ogImageId: string | null | undefined,
  coverImageId: string | null | undefined
): string | null {
  return trimOrNull(ogImageId) ?? trimOrNull(coverImageId);
}

export function ogKicker(
  format: string | null | undefined,
  sectionName?: string | null
): string {
  const label = formatArticleLabel(format).toUpperCase();
  const section = typeof sectionName === "string" ? sectionName.trim() : "";
  return section ? `${label} · ${section.toUpperCase()}` : label;
}

export function ogVersion(updatedAt: string | null | undefined): string | null {
  const ms = typeof updatedAt === "string" ? Date.parse(updatedAt) : NaN;
  return Number.isFinite(ms) && ms > 0 ? String(ms) : null;
}

/** `/api/og/{slug}`, plus `?v=` once the card has a version and `?lang=` when non-English. */
export function ogCardUrl(
  slug: string,
  updatedAt?: string | null,
  locale?: string | null
): string {
  const base = `${BASE_URL}/api/og/${slug}`;
  const params = new URLSearchParams();
  const version = ogVersion(updatedAt);
  if (version) params.set("v", version);
  if (locale && locale !== "en") params.set("lang", locale);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}
