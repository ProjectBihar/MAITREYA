/*
 * `next/og`, not the `@vercel/og` package this project also depends on: Next
 * rewrites that specifier to its own bundled copy
 * (`"@vercel/og$": "next/dist/server/og/image-response"`), so importing it by
 * name buys nothing. That bundled copy is old — it honours `object-fit` but
 * discards `object-position`, always cropping through the middle of the
 * picture. The focal point is therefore applied by the card itself rather than
 * left to the renderer; see `coverSize` in lib/og-card.tsx.
 */
import { ImageResponse } from "next/og";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createPublicClient } from "../../../../lib/supabase/public";
import { isMissingColumn } from "../../../../lib/supabase/missing-column";
import { cardTitle } from "../../../../lib/seo";
import { OgCard, OG_HEIGHT, OG_WIDTH } from "../../../../lib/og-card";
import { ogFonts } from "../../../../lib/og-fonts";
import { readImageSize, type ImageSize } from "../../../../lib/image-size";
import {
  normaliseOgAlign,
  normaliseOgFocal,
  ogKicker,
  ogObjectPosition,
  resolveOgDescription,
  resolveOgImageId,
  resolveOgTitle,
} from "../../../../lib/social-card";

export const runtime = "edge";

/*
 * Per-article share card. Cover art when the piece has one, otherwise the same
 * layout running full width -- never a different-looking card, because scrapers
 * cache whatever they are first handed.
 *
 * An editor may shape this card from the SOCIAL CARD section of the article
 * form: headline, standfirst, image, focal point, alignment. Every one of them
 * is optional and every one of them falls back to what the card does today, so
 * a piece nobody has ever configured renders exactly as it did before the
 * feature existed. The rules live in lib/social-card.ts so this route, the
 * admin preview and the page metadata cannot drift apart.
 */

/* The columns the card reads. */
const CARD_SELECT = `
  title,
  subtitle,
  format,
  category_id,
  cover_image_id,
  og_title,
  og_description,
  og_image_id,
  og_image_x,
  og_image_y,
  og_text_align
`;

/* The same card, as the row looked before migration 0023. */
const CARD_SELECT_PRE_0023 = `
  title,
  subtitle,
  format,
  category_id,
  cover_image_id
`;

type CardRow = {
  title: string;
  subtitle: string | null;
  format: string | null;
  category_id: string | null;
  cover_image_id: string | null;
  og_title?: string | null;
  og_description?: string | null;
  og_image_id?: string | null;
  og_image_x?: number | null;
  og_image_y?: number | null;
  og_text_align?: string | null;
};

/**
 * Read the published row this card is drawn from.
 *
 * PostgREST rejects a select naming a column it does not know yet, which would
 * otherwise turn every share card into a 404 if this route shipped ahead of
 * migration 0023. The admin already tolerates that shape of mismatch when it
 * creates an author, so the same recovery applies: retry once without the
 * newer columns and render the house card from the old ones.
 */
async function readCardRow(
  supabase: SupabaseClient,
  slug: string
): Promise<CardRow | null> {
  const { data, error } = await supabase
    .from("articles")
    .select(CARD_SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!error) return (data as CardRow | null) ?? null;
  if (!isMissingColumn(error)) throw error;

  const retry = await supabase
    .from("articles")
    .select(CARD_SELECT_PRE_0023)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (retry.error) throw retry.error;
  return (retry.data as CardRow | null) ?? null;
}

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  const supabase = createPublicClient();
  const article = await readCardRow(supabase, params.slug);

  /*
   * No published article under this slug. 404 rather than render a card: the
   * article page itself 404s, and a fabricated card for a dead URL gets cached
   * by scrapers indefinitely. The 404 page inherits the root layout, so those
   * visitors still get the house card from /api/og/site.
   */
  if (!article) {
    return new Response("Not found", {
      status: 404,
      headers: { "cache-control": "public, max-age=0, must-revalidate" },
    });
  }

  const title = article.title;
  const deck = article.subtitle ?? null;
  const categoryId = article.category_id;

  // The kicker doubles as the section label when the piece is filed under one.
  let sectionName = "";
  if (categoryId) {
    const { data: category } = await supabase
      .from("categories")
      .select("name")
      .eq("id", categoryId)
      .maybeSingle();
    sectionName = category?.name ?? "";
  }

  /*
   * Resolution, in the order the specification asks for:
   *
   *   title        og_title       ?? article.title
   *   description  og_description ?? article.subtitle
   *   image        og_image       ?? article.cover_image
   *   position     stored focal   ?? centre
   *   alignment    stored         ?? the house alignment
   *
   * Blank overrides are stored as NULL by the form; trimOrNull() is applied
   * again on the way out so an empty string written by any other client
   * cannot blank the card instead of inheriting from the article.
   */
  const socialTitle = resolveOgTitle(article.og_title, title);
  const socialDeck = resolveOgDescription(article.og_description, deck);
  const align = normaliseOgAlign(article.og_text_align);
  const focal = normaliseOgFocal(article.og_image_x, article.og_image_y);
  const imageId = resolveOgImageId(article.og_image_id, article.cover_image_id);

  let coverUrl: string | null = null;
  if (imageId) {
    const { data: media } = await supabase
      .from("media")
      .select("storage_path")
      .eq("id", imageId)
      .maybeSingle();

    const storagePath = media?.storage_path;
    if (storagePath) {
      coverUrl = supabase.storage
        .from("article-images")
        .getPublicUrl(storagePath).data.publicUrl;
    }
  }

  /*
   * The rasteriser crops `cover` through the middle of the picture and drops
   * `object-position`, so an off-centre focal point is applied by the card
   * itself from the source dimensions (see `coverSize` in lib/og-card.tsx).
   * The header probe costs one extra fetch, so it only runs when the focal
   * point is actually off centre — at 50/50 the card is byte-for-byte the one
   * that has always shipped, with no probe at all. Any failure (no cover,
   * unreadable bytes, unknown format) resolves to the same centred crop.
   */
  let coverSize: ImageSize | null = null;
  if (coverUrl && (focal.x !== 50 || focal.y !== 50)) {
    coverSize = await readImageSize(coverUrl);
  }

  return new ImageResponse(
    (
      <OgCard
        title={socialTitle}
        kicker={ogKicker(article.format, sectionName)}
        deck={socialDeck}
        coverUrl={coverUrl}
        coverSize={coverSize}
        pill={cardTitle(socialTitle)}
        align={align}
        imagePosition={ogObjectPosition(focal)}
      />
    ),
    { width: OG_WIDTH, height: OG_HEIGHT, fonts: ogFonts }
  );
}
