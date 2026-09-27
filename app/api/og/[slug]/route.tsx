import { ImageResponse } from "next/og";
import { createPublicClient } from "../../../../lib/supabase/public";
import { formatArticleLabel } from "../../../../lib/article-format";
import { cardTitle } from "../../../../lib/seo";
import {
  OgCard,
  OG_HEIGHT,
  OG_WIDTH,
  ogFonts,
} from "../../../../lib/og-card";

export const runtime = "edge";

/*
 * Per-article share card. Cover art when the piece has one, otherwise the same
 * layout running full width -- never a different-looking card, because scrapers
 * cache whatever they are first handed.
 */
export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  const supabase = createPublicClient();

  const { data: article } = await supabase
    .from("articles")
    .select("title, subtitle, format, category_id, cover_image_id")
    .eq("slug", params.slug)
    .eq("status", "published")
    .maybeSingle();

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

  const title = article.title as string;
  const deck = (article.subtitle as string | null | undefined) ?? null;
  const formatLabel = formatArticleLabel(article.format as string | null);

  let sectionName = "";
  const categoryId = article.category_id as string | null | undefined;
  if (categoryId) {
    const { data: category } = await supabase
      .from("categories")
      .select("name")
      .eq("id", categoryId)
      .maybeSingle();
    sectionName = (category?.name as string | undefined) ?? "";
  }

  const kicker = sectionName
    ? `${formatLabel.toUpperCase()} · ${sectionName.toUpperCase()}`
    : formatLabel.toUpperCase();

  let coverUrl: string | null = null;
  const coverImageId = article.cover_image_id as string | null | undefined;
  if (coverImageId) {
    const { data: media } = await supabase
      .from("media")
      .select("storage_path")
      .eq("id", coverImageId)
      .maybeSingle();
    const storagePath = media?.storage_path as string | undefined;
    if (storagePath) {
      coverUrl = supabase.storage
        .from("article-images")
        .getPublicUrl(storagePath).data.publicUrl;
    }
  }

  return new ImageResponse(
    (
      <OgCard
        title={title}
        kicker={kicker}
        deck={deck}
        coverUrl={coverUrl}
        pill={cardTitle(title)}
      />
    ),
    { width: OG_WIDTH, height: OG_HEIGHT, fonts: ogFonts }
  );
}
