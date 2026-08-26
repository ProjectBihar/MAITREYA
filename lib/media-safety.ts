/**
 * Phase 0 — block SVG uploads and unsafe image URLs in public HTML.
 */

const BLOCKED_UPLOAD_TYPES = new Set([
  "image/svg+xml",
  "image/svg",
]);

/** Rejects SVG and non-image uploads before Storage write. */
export function isAllowedImageUpload(file: File): boolean {
  if (!file.type.startsWith("image/")) {
    return false;
  }

  if (BLOCKED_UPLOAD_TYPES.has(file.type.toLowerCase())) {
    return false;
  }

  const ext = file.name.split(".").pop()?.toLowerCase();

  if (ext === "svg") {
    return false;
  }

  return true;
}

/** Only https image URLs; blocks data:, javascript:, and .svg assets. */
export function getSafePublicImageSrc(src: string | null | undefined): string | null {
  if (!src) return null;

  const trimmed = src.trim();

  if (!trimmed) return null;
  if (/^(data:|javascript:)/i.test(trimmed)) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  if (/\.svg(\?|#|$)/i.test(trimmed)) return null;

  return trimmed;
}
