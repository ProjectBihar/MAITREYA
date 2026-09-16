/**
 * Phase 0 — block SVG uploads and unsafe image URLs in public HTML.
 */

const ALLOWED_UPLOAD_TYPES: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/gif": ["gif"],
};

/** Rejects SVG and non-image uploads before Storage write. */
export function isAllowedImageUpload(file: File): boolean {
  const extensions = ALLOWED_UPLOAD_TYPES[file.type.toLowerCase()];
  if (!extensions) return false;
  const ext = file.name.split(".").pop()?.toLowerCase();
  return Boolean(ext && extensions.includes(ext));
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
