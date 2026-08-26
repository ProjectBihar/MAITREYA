/**
 * Serialize JSON-LD safely inside <script type="application/ld+json">.
 * JSON.stringify alone does not escape U+003C, which can break out of the tag.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
