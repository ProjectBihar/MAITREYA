import { OG_FONTS } from "./og-fonts.generated";

/*
 * Font payloads for the share-card renderer.
 *
 * Deliberately kept apart from lib/og-card.tsx: that module also exports the
 * <OgCard> component, which the admin's live preview renders in the browser.
 * Importing the base64 faces from there would drag this whole bundle into the
 * newsroom's JavaScript for no reason — the browser gets the same two
 * typefaces through next/font instead (see OG_FONT_STACKS in og-card.tsx).
 *
 * The faces themselves are generated at build time by
 * scripts/gen-og-fonts.mjs (see the header of that file for why).
 */

/** Base64 -> bytes. Satori takes an ArrayBuffer; atob exists on edge and Node. */
function fontData(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/** Font descriptors for ImageResponse, in the site's own faces. */
export const ogFonts = [
  {
    name: "Mackinac",
    data: fontData(OG_FONTS.Mackinac.base64),
    weight: 500 as const,
    style: "normal" as const,
  },
  {
    name: "Calluna",
    data: fontData(OG_FONTS.Calluna.base64),
    weight: 400 as const,
    style: "normal" as const,
  },
];
