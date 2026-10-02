"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { OgCard, OG_FONT_STACKS, OG_DECK_CHARS, OG_TITLE_CHARS } from "../../../lib/og-card";
import { cardTitle } from "../../../lib/seo";
import {
  OG_ALIGNMENTS,
  OG_FOCAL_CELLS,
  ogKicker,
  ogObjectPosition,
  resolveOgDescription,
  resolveOgTitle,
  trimOrNull,
  type OgAlign,
} from "../../../lib/social-card";
import type { ArticleFormApi, Option } from "./useArticleForm";

/*
 * SOCIAL CARD — Phase 1.
 *
 * The preview is not a lookalike: it renders <OgCard>, the very component
 * /api/og/[slug] rasterises with Satori, fed by the same resolvers in
 * lib/social-card.ts that the edge route uses. Nothing here decides what the
 * card shows; it only edits the fields the card already reads. Two things do
 * differ, and are parameterised for exactly that reason:
 *
 *   - fonts: Satori wants registered family names, the browser wants the
 *     next/font variables (see OG_FONT_STACKS);
 *   - scale: the card is 1200 x 630 and is drawn at that size, then scaled
 *     down to the rail. Scaling the drawing rather than restyling it keeps
 *     every proportion, including the crop, identical to the real card.
 *
 * Everything optional is left optional: an empty field means "inherit", and
 * the caption under the preview says so in words, so an untouched article
 * still looks automatic rather than half-configured.
 */

const CARD_WIDTH = 1200;
const CARD_HEIGHT = 630;

const ALIGN_LABEL: Record<OgAlign, string> = {
  left: "Left",
  center: "Centre",
  right: "Right",
};

/** Where the card is drawn at full size, then scaled to the rail's width. */
function ScaledCard({ children }: { children: React.ReactNode }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const measure = () => setScale(frame.clientWidth / CARD_WIDTH);
    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="pj-og-frame" ref={frameRef}>
      {scale > 0 ? (
        <div
          className="pj-og-canvas"
          style={{
            width: CARD_WIDTH,
            height: CARD_HEIGHT,
            transform: `scale(${scale})`,
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

export default function SocialCardSection({
  form,
  categories,
  liveHref,
}: {
  form: ArticleFormApi;
  categories: Option[];
  /** Resolved card URL, offered only once the piece is live and saved. */
  liveHref: string | null;
}) {
  const socialTitle = resolveOgTitle(form.ogTitle, form.title);
  const socialDeck = resolveOgDescription(form.ogDescription, form.subtitle);
  const sectionName =
    categories.find((category) => category.id === form.categoryId)?.name ?? null;
  const imageUrl = form.ogImagePreview ?? form.coverPreview;

  const hasTitleOverride = Boolean(trimOrNull(form.ogTitle));
  const hasDeckOverride = Boolean(trimOrNull(form.ogDescription));
  const hasImageOverride = Boolean(form.ogImagePreview);
  const isAutomatic =
    !hasTitleOverride &&
    !hasDeckOverride &&
    !hasImageOverride &&
    form.ogFocal.x === 50 &&
    form.ogFocal.y === 50 &&
    form.ogAlign === "left";

  return (
    <section className="pj-side-section pj-side-social">
      <div className="pj-social-head">
        <p className="admin-eyebrow">SOCIAL CARD</p>

        <button
          type="button"
          className="pj-mini-btn"
          onClick={form.resetSocialCard}
          disabled={Boolean(form.busy)}
          title="Back to the automatic card: inherited headline, standfirst and cover, centre focus, left aligned"
        >
          Reset to automatic
        </button>
      </div>

      <ScaledCard>
        <OgCard
          title={socialTitle}
          kicker={ogKicker(form.format, sectionName)}
          deck={socialDeck}
          coverUrl={imageUrl}
          pill={cardTitle(socialTitle)}
          align={form.ogAlign}
          imagePosition={ogObjectPosition(form.ogFocal)}
          fonts={OG_FONT_STACKS.browser}
        />
      </ScaledCard>

      <p className="pj-social-caption">
        {isAutomatic
          ? "Automatic — this card follows the article itself."
          : [
              hasTitleOverride ? "Own headline" : "Headline inherited",
              hasDeckOverride ? "Own standfirst" : "Standfirst inherited",
              hasImageOverride ? "Own image" : "Cover as image",
              form.ogFocal.x !== 50 || form.ogFocal.y !== 50
                ? "Focus set"
                : null,
              form.ogAlign !== "left" ? `${ALIGN_LABEL[form.ogAlign]} aligned` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
      </p>

      {liveHref ? (
        <p className="pj-social-live">
          <Link href={liveHref} target="_blank">
            Open the live card ↗
          </Link>
        </p>
      ) : null}

      <label className="pj-field pj-social-field">
        <span className="pj-field-name">Social headline</span>
        <input
          type="text"
          value={form.ogTitle}
          onChange={(event) => form.setOgTitle(event.target.value)}
          placeholder={form.title || "The article headline"}
          aria-label="Social headline"
        />
        <small className="pj-field-hint">
          {hasTitleOverride
            ? `Shown instead of “${form.title}”.`
            : `Empty, so the card shows “${form.title}”.`}
          {socialTitle.length > OG_TITLE_CHARS ? " Trimmed on the card." : ""}
        </small>
      </label>

      <label className="pj-field pj-social-field">
        <span className="pj-field-name">Social description</span>
        <textarea
          value={form.ogDescription}
          rows={3}
          onChange={(event) => form.setOgDescription(event.target.value)}
          placeholder={form.subtitle || "The standfirst"}
          aria-label="Social description"
        />
        <small className="pj-field-hint">
          {hasDeckOverride
            ? "Shown on the card instead of the standfirst."
            : "Empty, so the card shows the standfirst."}
          {(socialDeck ?? "").length > OG_DECK_CHARS ? " Trimmed on the card." : ""}
        </small>
      </label>

      <div className="pj-field pj-social-field">
        <span className="pj-field-name">Social image</span>

        {form.ogImagePreview ? (
          <div className="pj-og-image">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={form.ogImagePreview} alt="" />

            <div className="pj-og-image-actions">
              <label className="pj-mini-btn pj-mini-file">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  hidden
                  onChange={form.handleOgImageChange}
                  disabled={Boolean(form.busy)}
                />
                Choose another
              </label>

              <button
                type="button"
                className="pj-mini-btn"
                onClick={form.resetOgImage}
                disabled={Boolean(form.busy)}
              >
                Use article cover
              </button>
            </div>

            {form.ogImageFile ? (
              <small className="pj-field-hint">
                New image — uploads the next time you save.
              </small>
            ) : (
              <small className="pj-field-hint">
                Used only for sharing. The article’s cover is unchanged.
              </small>
            )}
          </div>
        ) : (
          <label className="pj-cover-dropzone pj-og-dropzone">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              hidden
              onChange={form.handleOgImageChange}
              disabled={Boolean(form.busy)}
            />

            <strong>Add a social image</strong>
            <small>
              {form.coverPreview
                ? "JPG, PNG or WebP · up to 5 MB · until then the article cover is used"
                : "JPG, PNG or WebP · up to 5 MB · optional — the card works without one"}
            </small>
          </label>
        )}
      </div>

      <div className="pj-field pj-social-field">
        <span className="pj-field-name">Image focus</span>

        {imageUrl ? (
          <div className="pj-focal">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="" />

            <div
              className="pj-focal-grid"
              role="group"
              aria-label="Which part of the image survives the crop"
            >
              {OG_FOCAL_CELLS.map((cell) => {
                const on =
                  cell.x === form.ogFocal.x && cell.y === form.ogFocal.y;

                return (
                  <button
                    key={cell.label}
                    type="button"
                    className={on ? "pj-focal-cell is-on" : "pj-focal-cell"}
                    aria-pressed={on}
                    aria-label={cell.label}
                    title={cell.label}
                    onClick={() => form.setOgFocal({ x: cell.x, y: cell.y })}
                  />
                );
              })}
            </div>
          </div>
        ) : (
          <p className="pj-field-hint">
            Add an image to choose which part of it survives the crop.
          </p>
        )}

        <small className="pj-field-hint">
          The card is 1200 × 630, so a portrait or wide image is cropped. The
          chosen cell is what stays in frame; the centre is the default.
        </small>
      </div>

      <div className="pj-field pj-social-field">
        <span className="pj-field-name">Text alignment</span>

        <div className="pj-segmented" role="group" aria-label="Text alignment">
          {OG_ALIGNMENTS.map((value) => (
            <button
              key={value}
              type="button"
              className={
                form.ogAlign === value
                  ? "pj-segment is-on"
                  : "pj-segment"
              }
              aria-pressed={form.ogAlign === value}
              onClick={() => form.setOgAlign(value)}
            >
              {ALIGN_LABEL[value]}
            </button>
          ))}
        </div>

        <small className="pj-field-hint">
          One setting moves the kicker, headline, standfirst and pill together.
          Left is how MAITREYA’s cards have always set them.
        </small>
      </div>
    </section>
  );
}
