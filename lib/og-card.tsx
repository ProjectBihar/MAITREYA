import { OG_FONTS } from "./og-fonts.generated";

/*
 * The share card.
 *
 * One layout for every platform and every piece: a near-black panel carrying
 * the headline and deck in the magazine's own serifs, and the article's cover
 * bleeding off the right edge. Both /api/og/site and /api/og/[slug] render
 * this, so a link shared from any surface looks the same everywhere.
 *
 * Notes on the constraints this works within:
 *  - Satori has no text-overflow/line-clamp, so truncation is done here in JS
 *    (see clip()).
 *  - `<img>` is required for the cover; Next's <Image> does not exist here.
 *  - Every colour is a literal. CSS custom properties are not resolved by
 *    Satori, so these mirror the tokens in app/globals.css.
 */

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

/** Panel colour: the dark surface behind the type, matching the icon mark. */
const INK = "#111111";
/** Headline cream, lifted from the icon's M. */
const CREAM = "#F5F1E8";
/** Running text, dimmed against INK. */
const MUTED = "#9C9C95";
/** Pure black for the title pill, so it reads as a chip on the panel. */
const PILL = "#000000";

/** Proportions of the reference layout: panel just under half the width. */
const PANEL_RATIO = 0.45;

/**
 * Clip to a word boundary and add an ellipsis.
 *
 * Cards are cached by scrapers for the life of the URL, so an over-long
 * headline has to be trimmed here rather than allowed to overflow the panel.
 */
export function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;

  const hard = clean.slice(0, max - 1);
  const lastSpace = hard.lastIndexOf(" ");
  // Only honour the word boundary if it does not gut the string.
  const body = lastSpace > max * 0.6 ? hard.slice(0, lastSpace) : hard;
  return `${body.replace(/[\s,;:.!?-]+$/, "")}…`;
}

export type OgCardProps = {
  title: string;
  /** Small caps label above the title: format + section, when known. */
  kicker?: string;
  /** Standfirst / subtitle. */
  deck?: string | null;
  /** Public URL of the cover image. Omit for a text-only card. */
  coverUrl?: string | null;
  /** Text inside the bottom pill; usually "{Title} | MAITREYA". */
  pill: string;
};

function Monogram() {
  return (
    <div
      style={{
        position: "absolute",
        right: 28,
        bottom: 28,
        width: 58,
        height: 58,
        borderRadius: 14,
        backgroundColor: INK,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: CREAM,
        fontFamily: "Mackinac",
        fontSize: 34,
        letterSpacing: "0.01em",
      }}
    >
      M
    </div>
  );
}

export function OgCard({
  title,
  kicker,
  deck,
  coverUrl,
  pill,
}: OgCardProps) {
  const hasCover = Boolean(coverUrl);
  const panelWidth = hasCover ? Math.round(OG_WIDTH * PANEL_RATIO) : OG_WIDTH;

  /*
   * Headline size steps down with length so a long title wraps to about three
   * lines rather than filling the panel and shoving the deck into the rule.
   * (Measured against the rendered cards, not guessed.)
   */
  const titleSize = title.length <= 36 ? 56 : title.length <= 64 ? 48 : 42;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "row",
        backgroundColor: INK,
        borderRadius: 28,
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* Type panel */}
      <div
        style={{
          width: panelWidth,
          display: "flex",
          flexDirection: "column",
          padding: hasCover ? "54px 36px 46px 56px" : "76px 90px 66px",
          backgroundColor: INK,
        }}
      >
        {kicker ? (
          <div
            style={{
              fontFamily: "Mackinac",
              fontSize: 18,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: MUTED,
              marginBottom: 22,
            }}
          >
            {clip(kicker, 32)}
          </div>
        ) : null}

        {/*
         * The headline and deck share a shrinkable column, so an unusually
         * long pair of them compresses here instead of pushing the rule and
         * the pill off the bottom of the card.
         */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flexShrink: 1,
            minHeight: 0,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              fontFamily: "Mackinac",
              fontSize: titleSize,
              lineHeight: 1.06,
              letterSpacing: "-0.019em",
              color: CREAM,
              display: "flex",
            }}
          >
            {clip(title, 104)}
          </div>

          {deck ? (
            <div
              style={{
                fontFamily: "Calluna",
                fontSize: 23,
                lineHeight: 1.42,
                color: MUTED,
                textAlign: "center",
                marginTop: 30,
                display: "flex",
                maxWidth: hasCover ? 372 : 720,
              }}
            >
              {clip(deck, 96)}
            </div>
          ) : null}
        </div>

        {/* Hairline, then the pill, pinned to the bottom of the panel. */}
        <div
          style={{
            marginTop: "auto",
            paddingTop: 26,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              width: 84,
              height: 3,
              backgroundColor: CREAM,
              marginBottom: 24,
              opacity: 0.85,
            }}
          />

          <div
            style={{
              display: "flex",
              alignItems: "center",
              alignSelf: "flex-start",
              maxWidth: "100%",
              backgroundColor: PILL,
              borderRadius: 999,
              padding: "12px 22px",
            }}
          >
            <div
              style={{
                fontFamily: "Calluna",
                fontSize: 19,
                lineHeight: 1.25,
                color: "#FFFFFF",
                display: "flex",
                /*
                 * One line, always. The chip is opaque, so if it ever outgrew
                 * the panel it would simply sit over the cover rather than
                 * reflow -- the same move the reference layout makes. clip()
                 * caps the length so that stays within the panel anyway.
                 */
                whiteSpace: "nowrap",
              }}
            >
              {clip(pill, 52)}
            </div>
          </div>
        </div>
      </div>

      {/*
       * Cover, full bleed to the right edge. The rounded corners are set on the
       * image itself: Satori clips overflow on the parent, but the child <img>
       * still paints square corners.
       */}
      {hasCover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={coverUrl as string}
          alt=""
          width={OG_WIDTH - panelWidth}
          height={OG_HEIGHT}
          style={{
            width: OG_WIDTH - panelWidth,
            height: OG_HEIGHT,
            objectFit: "cover",
            objectPosition: "center",
            borderTopRightRadius: 28,
            borderBottomRightRadius: 28,
          }}
        />
      ) : null}

      <Monogram />
    </div>
  );
}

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
