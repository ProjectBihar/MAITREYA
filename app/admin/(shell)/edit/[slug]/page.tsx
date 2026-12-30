import { notFound } from "next/navigation";
import { createClient } from "../../../../../lib/supabase/server";
import { isMissingColumn, isMissingSchema } from "../../../../../lib/supabase/missing-column";
import { TRANSLATION_PUBLIC_SELECT } from "../../../../../lib/translations";
import type { ArticleTranslation, Option } from "../../../../../lib/types";
import ArticleForm from "../../../components/ArticleForm";
import type { ExistingArticle } from "../../../components/useArticleForm";

export const dynamic = "force-dynamic";

const ARTICLE_SELECT = `
  id,
  title,
  subtitle,
  slug,
  status,
  featured,
  editorial_order,
  author_id,
  category_id,
  cover_image_id,
  published_at,
  publish_at,
  content,
  meta_description,
  corrected_note,
  updated_at,
  format,
  og_title,
  og_description,
  og_image_id,
  og_image_x,
  og_image_y,
  og_text_align
`;

const ARTICLE_SELECT_PRE_0023 = `
  id,
  title,
  subtitle,
  slug,
  status,
  featured,
  editorial_order,
  author_id,
  category_id,
  cover_image_id,
  published_at,
  publish_at,
  content,
  meta_description,
  corrected_note,
  updated_at,
  format
`;

export default async function EditArticlePage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createClient();

  const [
    { data: article, error },
    { data: authors },
    { data: categories },
  ] = await Promise.all([
    (async () => {
      const first = await supabase
        .from("articles")
        .select(ARTICLE_SELECT)
        .eq("slug", params.slug)
        .single();

      if (isMissingColumn(first.error)) {
        return supabase
          .from("articles")
          .select(ARTICLE_SELECT_PRE_0023)
          .eq("slug", params.slug)
          .single();
      }

      return first;
    })(),

    supabase.from("authors").select("id, name").order("name"),

    supabase.from("categories").select("id, name, slug").order("name"),
  ]);

  if (error || !article) {
    notFound();
  }

  let coverUrl: string | null = null;
  let coverAlt: string | null = null;
  let coverCredit: string | null = null;
  let coverCaption: string | null = null;
  let ogImageUrl: string | null = null;

  const coverId = article.cover_image_id as string | null;
  const ogImageId = article.og_image_id as string | null;
  const imageIds = [coverId, ogImageId].filter(
    (value): value is string => Boolean(value)
  );

  if (imageIds.length) {
    const { data: images } = await supabase
      .from("media")
      .select("id, storage_path, alt_text, caption, credit")
      .in("id", imageIds);

    const byId = new Map(
      (images ?? []).map((image) => [image.id as string, image])
    );

    const cover = coverId ? byId.get(coverId) : undefined;
    if (cover?.storage_path) {
      coverUrl = supabase.storage
        .from("article-images")
        .getPublicUrl(cover.storage_path).data.publicUrl;
      coverAlt = (cover.alt_text as string | null) ?? null;
      coverCredit = (cover.credit as string | null) ?? null;
      coverCaption = (cover.caption as string | null) ?? null;
    }

    const ogImage = ogImageId ? byId.get(ogImageId) : undefined;
    if (ogImage?.storage_path) {
      ogImageUrl = supabase.storage
        .from("article-images")
        .getPublicUrl(ogImage.storage_path).data.publicUrl;
    }
  }

  const existing: ExistingArticle = {
    ...(article as unknown as ExistingArticle),
    cover_url: coverUrl,
    cover_alt: coverAlt,
    cover_credit: coverCredit,
    cover_caption: coverCaption,
    og_image_url: ogImageUrl,
  };

  let initialTranslations: ArticleTranslation[] = [];
  {
    const { data: transData, error: transError } = await supabase
      .from("article_translations")
      .select(TRANSLATION_PUBLIC_SELECT)
      .eq("article_id", existing.id);

    if (!transError && transData) {
      initialTranslations = transData as unknown as ArticleTranslation[];
    } else if (transError && !isMissingSchema(transError)) {
      console.error("Failed to load article_translations:", transError.message);
    }
  }

  return (
    <div className="pj-page pj-page-wide pj-editor-page">
      <header className="pj-page-head">
        <p className="admin-eyebrow">
          EDIT ·{" "}
          {(article as { status: string }).status.toUpperCase()}
        </p>

        <h1>Edit article</h1>
        <p className="pj-page-sub">
          English autosaves. Use the tabs to edit Maithili, Bhojpuri, and Magahi versions.
        </p>
      </header>

      <ArticleForm
        mode="edit"
        authors={(authors ?? []) as Option[]}
        categories={(categories ?? []) as Option[]}
        article={existing}
        initialTranslations={initialTranslations}
      />
    </div>
  );
}
