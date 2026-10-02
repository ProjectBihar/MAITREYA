import { DEFAULT_OG_ALIGN, type OgAlign } from "./social-card";
import type { ImageSize } from "./image-size";

/*
 * The share card.
 *
 * One layout for every platform and every piece: a near-black panel carrying
 * the headline and deck in the magazine's own serifs, and the article's cover
 * bleeding off the right edge. Both /api/og/site and /api/og/[slug] render
 * this, so a link shared from any surface looks the same everywhere.
 *
 * The admin's SOCIAL CARD preview renders this very component in the browser,
 * so what an editor sees while composing is the same tree the edge route
 * rasterises. Two things are therefore parameterised rather than duplicated:
 * the font stacks (Satori needs the names registered with ImageResponse; the
 * browser needs the next/font CSS variables) and the cover crop. Layout,
 * colours, clipping and type scale stay shared and untouched.
 *
 * Notes on the constraints this works within:
 *  - Satori has no text-overflow/line-clamp, so truncation is done here in JS
 *    (see clip()).
 *  - `<img>` is required for the cover; Next's <Image> does not exist here.
 *  - Every colour is a literal. CSS custom properties are not resolved by
 *    Satori, so these mirror the tokens in app/globals.css.
 *  - A <div> behaves as a flex container here, so a block of text is a flex
 *    item parked at flex-start and `textAlign` alone moves nothing while the
 *    item still fits on one line. Alignment is therefore applied through
 *    `justifyContent` (or `alignSelf` where the block has its own width cap)
 *    *and* `textAlign` together — otherwise left/centre/right would change one
 *    property and leave the card looking identical.
 */

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

/**
 * Font stacks, in the two dialects this component is rendered in.
 *
 * `satori` names the faces registered in lib/og-fonts.ts and passed to
 * ImageResponse; `browser` names the variables app/layout.tsx installs via
 * next/font, which resolve to the same two typeface files. Anything else on
 * the card is identical between the two, which is what keeps the admin
 * preview honest.
 */
export const OG_FONT_STACKS = {
  satori: { title: "Mackinac", body: "Calluna" },
  browser: {
    title: "var(--font-mackinac), Georgia, serif",
    body: "var(--font-calluna), Georgia, serif",
  },
} as const;

export type OgFontStack = {
  title: string;
  body: string;
};

/** Panel colour: the dark surface behind the type, matching the icon mark. */
const INK = "#111111";
/** Headline cream, lifted from the icon's M. */
const CREAM = "#F5F1E8";
/** Running text, dimmed against INK. */
const MUTED = "#9C9C95";
/** Pure black for the title pill, so it reads as a chip on the panel. */
const PILL = "#000000";

/** Light variant colours (for the house card at /api/og/site). */
const PAPER = "#F2F2EF";
const INK_LIGHT = "#131312";
const MUTED_LIGHT = "#575757";
const PILL_LIGHT = "#131312";

/** Proportions of the reference layout: panel just under half the width. */
const PANEL_RATIO = 0.45;

/**
 * Character budgets, exported so the admin preview can tell an editor when
 * their wording will be trimmed — the number and the trimming must come from
 * the same place, or the preview would promise text the card will not show.
 */
export const OG_TITLE_CHARS = 104;
export const OG_DECK_CHARS = 96;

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
  /** Colour variant: "dark" (default, article cards) or "light" (house card). */
  variant?: "dark" | "light";
  /**
   * Which edge the text block hangs from.
   * Defaults to the house alignment, which is what an uncustomised article
   * renders — see DEFAULT_OG_ALIGN in lib/social-card.ts.
   */
  align?: OgAlign;
  /**
   * `object-position` for the cover crop, e.g. `"0% 100%"`.
   * `object-fit: cover` still does the cropping; this chooses what survives it.
   */
  imagePosition?: string;
  /**
   * Intrinsic pixel size of the cover, supplied by the OG route only.
   *
   * The browser applies `object-position` itself, so the editor's preview
   * needs nothing more. The renderer that rasterises the card for scrapers is
   * an older build that drops `object-position` on the floor and always crops
   * through the middle of the picture — so wherever a focal point is set, the
   * card works the crop out here and places the image at the exact offset CSS
   * would have chosen, using the same arithmetic: scale to cover, then shift by
   * `(scaled - box) * focal`.
   *
   * Omitted for a centred focal point, where the renderer's own middle crop is
   * already the right answer and the card stays exactly as it has always been.
   */
  coverSize?: ImageSize | null;
  /** Font stacks. Defaults to the Satori names; the browser preview overrides. */
  fonts?: OgFontStack;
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
  variant = "dark",
  align = DEFAULT_OG_ALIGN,
  imagePosition = "50% 50%",
  coverSize = null,
  fonts = OG_FONT_STACKS.satori,
}: OgCardProps) {
  const hasCover = Boolean(coverUrl);
  const panelWidth = hasCover ? Math.round(OG_WIDTH * PANEL_RATIO) : OG_WIDTH;
  const imageWidth = OG_WIDTH - panelWidth;

  /*
   * The focal crop, worked out the way CSS works it out.
   *
   * Only the renderer ever passes `coverSize`, and only when the focal point
   * is off centre — at the centre the renderer's own crop is already correct
   * and this stays untouched. Everything below is the `object-fit: cover` +
   * `object-position` algorithm in four lines: scale until both axes cover,
   * then slide the picture back by the slack times the focal fraction.
   */
  const focalCrop = (() => {
    if (!coverUrl || !coverSize) return null;
    if (!coverSize.width || !coverSize.height) return null;

    const toFraction = (part: string | undefined): number => {
      if (!part || !part.endsWith("%")) return 0.5;
      const value = Number.parseFloat(part) / 100;
      return Number.isFinite(value) ? value : 0.5;
    };
    const parts = imagePosition.split(" ");
    const focusX = toFraction(parts[0]);
    const focusY = toFraction(parts[1]);

    const scale = Math.max(
      imageWidth / coverSize.width,
      OG_HEIGHT / coverSize.height
    );

    const scaledWidth = coverSize.width * scale;
    const scaledHeight = coverSize.height * scale;

    return {
      left: -Math.round((scaledWidth - imageWidth) * focusX),
      top: -Math.round((scaledHeight - OG_HEIGHT) * focusY),
      width: Math.round(scaledWidth),
      height: Math.round(scaledHeight),
    };
  })();

  const isLight = variant === "light";
  const panelBg = isLight ? PAPER : INK;
  const titleColor = isLight ? INK_LIGHT : CREAM;
  const deckColor = isLight ? MUTED_LIGHT : MUTED;
  const kickerColor = isLight ? MUTED_LIGHT : MUTED;
  const ruleColor = isLight ? INK_LIGHT : CREAM;
  const pillBg = isLight ? PILL_LIGHT : PILL;
  const pillText = isLight ? PAPER : "#FFFFFF";
  const monogramBg = isLight ? INK_LIGHT : INK;
  const monogramText = isLight ? PAPER : CREAM;

  /*
   * One switch drives every text block on the card, so the whole editorial
   * block moves together rather than each element answering to its own
   * control. `hAlign` places a block across the column (cross-axis in the
   * panel, main axis inside each text block); `textAlign` re-rags the lines
   * once a block is wide enough to wrap.
   */
  const hAlign: "flex-start" | "center" | "flex-end" =
    align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start";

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
        backgroundColor: panelBg,
        borderRadius: 28,
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* Type panel */}
      <div
        style={{
          width: panelWidth,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: hasCover ? "0 36px" : "0 90px",
          backgroundColor: panelBg,
        }}
      >
        {/* Top spacer — pushes the text block down to vertical center. */}
        <div style={{ flex: 1, minHeight: 0 }} />

        {kicker ? (
          <div
            style={{
              fontFamily: fonts.title,
              fontSize: 18,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: kickerColor,
              marginBottom: 22,
              display: "flex",
              justifyContent: hAlign,
              textAlign: align,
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
              fontFamily: fonts.title,
              fontSize: titleSize,
              lineHeight: 1.06,
              letterSpacing: "-0.019em",
              color: titleColor,
              display: "flex",
              justifyContent: hAlign,
              textAlign: align,
            }}
          >
            {clip(title, OG_TITLE_CHARS)}
          </div>

          {deck ? (
            <div
              style={{
                fontFamily: fonts.body,
                fontSize: 23,
                lineHeight: 1.42,
                color: deckColor,
                marginTop: 30,
                display: "flex",
                /*
                 * The deck is the one block with its own width cap, so it is
                 * moved across the column by `alignSelf` instead — otherwise a
                 * capped box would sit at the left edge whatever the card
                 * asked for, and "right" would leave the standfirst hanging
                 * 96px short of the headline above it.
                 */
                alignSelf: hAlign,
                justifyContent: hAlign,
                textAlign: align,
                maxWidth: hasCover ? 372 : 720,
              }}
            >
              {clip(deck, OG_DECK_CHARS)}
            </div>
          ) : null}
        </div>

        {/* Gap between deck and pill. */}
        <div style={{ height: 40 }} />

        {/* Pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            alignSelf: hAlign,
            maxWidth: "100%",
            backgroundColor: pillBg,
            borderRadius: 999,
            padding: "12px 22px",
          }}
        >
          <div
            style={{
              fontFamily: fonts.body,
              fontSize: 19,
              lineHeight: 1.25,
              color: pillText,
              display: "flex",
              whiteSpace: "nowrap",
            }}
          >
            {clip(pill, 52)}
          </div>
        </div>

        {/* Bottom breathing room so the pill never kisses the edge. */}
        <div style={{ flex: 1, minHeight: 32 }} />
      </div>

      {/*
       * Cover, full bleed to the right edge. The rounded corners are set on the
       * image itself: Satori clips overflow on the parent, but the child <img>
       * still paints square corners.
       *
       * `object-fit: cover` does the cropping and `object-position` says which
       * part of the picture survives it — the same two properties the browser
       * preview applies to the same element. The rasteriser used for scrapers
       * is an older build that drops `object-position` and always crops through
       * the middle, so when the focal point is off centre the card instead
       * places a pre-scaled copy of the picture at the exact offset CSS would
       * have chosen (`focalCrop` above). At the centre `focalCrop` is null and
       * this is byte-for-byte the card that has always shipped.
       */}
      {hasCover ? (
        focalCrop ? (
          <div
            style={{
              position: "relative",
              display: "flex",
              width: imageWidth,
              height: OG_HEIGHT,
              overflow: "hidden",
              borderTopRightRadius: 28,
              borderBottomRightRadius: 28,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverUrl as string}
              alt=""
              width={focalCrop.width}
              height={focalCrop.height}
              style={{
                position: "absolute",
                left: focalCrop.left,
                top: focalCrop.top,
                width: focalCrop.width,
                height: focalCrop.height,
              }}
            />
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl as string}
            alt=""
            width={imageWidth}
            height={OG_HEIGHT}
            style={{
              width: imageWidth,
              height: OG_HEIGHT,
              objectFit: "cover",
              objectPosition: imagePosition,
              borderTopRightRadius: 28,
              borderBottomRightRadius: 28,
            }}
          />
        )
      ) : null}

      <div
        style={{
          position: "absolute",
          right: 28,
          bottom: 28,
          width: 58,
          height: 58,
          borderRadius: 14,
          backgroundColor: monogramBg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: monogramText,
          fontFamily: fonts.title,
          fontSize: 34,
          letterSpacing: "0.01em",
        }}
      >
        M
      </div>
    </div>
  );
}
