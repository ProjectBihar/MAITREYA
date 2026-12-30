import { ImageResponse } from "next/og";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createPublicClient } from "../../../../lib/supabase/public";
import { isMissingColumn, isMissingSchema } from "../../../../lib/supabase/missing-column";
import { cardTitle } from "../../../../lib/seo";
import { OgCard, OG_HEIGHT, OG_WIDTH } from "../../../../lib/og-card";
import { ogFonts } from "../../../../lib/og-fonts";
import { readImageSize, type ImageSize } from "../../../../lib/image-size";
import {
  DEFAULT_LOCALE,
  LANG_QUERY_PARAM,
  isDevanagariLocale,
  isLocale,
  pickLocalizedField,
  type Locale,
} from "../../../../lib/i18n";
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

const CARD_SELECT = `
  id,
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

const CARD_SELECT_PRE_0023 = `
  id,
  title,
  subtitle,
  format,
  category_id,
  cover_image_id
`;

type CardRow = {
  id: string;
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

const DEVANAGARI_RE = /[\u0900-\u097F]/;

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

async function readTranslatedCard(
  supabase: SupabaseClient,
  articleId: string,
  locale: Locale
): Promise<{
  title: string;
  summary: string | null;
  og_title: string | null;
  og_description: string | null;
  locale: Locale;
} | null> {
  const locales = locale === "en" ? ["en"] : [locale, "en"];
  const { data, error } = await supabase
    .from("article_translations")
    .select("locale, title, summary, og_title, og_description")
    .eq("article_id", articleId)
    .eq("status", "published")
    .in("locale", locales);

  if (error) {
    if (isMissingSchema(error)) return null;
    throw error;
  }

  const rows = (data ?? []) as Array<{
    locale: Locale;
    title: string;
    summary: string | null;
    og_title: string | null;
    og_description: string | null;
  }>;

  const exact = rows.find((r) => r.locale === locale);
  if (exact) return exact;
  return rows.find((r) => r.locale === "en") ?? null;
}

export async function GET(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const url = new URL(request.url);
  const queryLang = url.searchParams.get(LANG_QUERY_PARAM);
  const requestedLocale: Locale = isLocale(queryLang) ? queryLang : DEFAULT_LOCALE;

  const supabase = createPublicClient();
  const article = await readCardRow(supabase, params.slug);

  if (!article) {
    return new Response("Not found", {
      status: 404,
      headers: { "cache-control": "public, max-age=0, must-revalidate" },
    });
  }

  const translated = await readTranslatedCard(
    supabase,
    article.id,
    requestedLocale
  );

  const effectiveLocale: Locale = translated?.locale ?? "en";
  const title = translated?.title?.trim() || article.title;
  const deck = translated ? translated.summary : (article.subtitle ?? null);
  const rawOgTitle = translated?.og_title ?? article.og_title;
  const rawOgDescription = translated?.og_description ?? article.og_description;
  const categoryId = article.category_id;

  let sectionName = "";
  if (categoryId) {
    const first = await supabase
      .from("categories")
      .select("name, name_mai, name_bho, name_mag")
      .eq("id", categoryId)
      .maybeSingle();

    let catRow: Record<string, unknown> | null = null;
    if (isMissingColumn(first.error)) {
      const retry = await supabase
        .from("categories")
        .select("name")
        .eq("id", categoryId)
        .maybeSingle();
      catRow = (retry.data as unknown as Record<string, unknown> | null) ?? null;
    } else {
      catRow = (first.data as unknown as Record<string, unknown> | null) ?? null;
    }

    sectionName = pickLocalizedField(catRow, "name", effectiveLocale) ?? "";
  }

  const socialTitle = resolveOgTitle(rawOgTitle, title);
  const socialDeck = resolveOgDescription(rawOgDescription, deck);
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

  const hasDevanagari =
    isDevanagariLocale(effectiveLocale) ||
    DEVANAGARI_RE.test(socialTitle) ||
    DEVANAGARI_RE.test(socialDeck ?? "");

  if (hasDevanagari) {
    if (coverUrl) {
      try {
        const imgRes = await fetch(coverUrl);
        if (imgRes.ok) {
          const contentType = imgRes.headers.get("content-type") ?? "image/jpeg";
          return new Response(imgRes.body, {
            status: 200,
            headers: {
              "content-type": contentType,
              "cache-control": "public, max-age=3600, s-maxage=86400",
            },
          });
        }
      } catch {
        return Response.redirect(coverUrl, 302);
      }
      return Response.redirect(coverUrl, 302);
    }

    const siteCardUrl = new URL("/api/og/site", url.origin).toString();
    return Response.redirect(siteCardUrl, 302);
  }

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
