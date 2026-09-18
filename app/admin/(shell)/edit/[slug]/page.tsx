import { notFound } from "next/navigation";
import { createClient } from "../../../../../lib/supabase/server";
import type { Option } from "../../../../../lib/types";
import ArticleForm from "../../../components/ArticleForm";
import type { ExistingArticle } from "../../../components/useArticleForm";

export const dynamic = "force-dynamic";

export default async function EditArticlePage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createClient();

  const [{ data: article, error }, { data: authors }, { data: categories }] =
    await Promise.all([
      supabase
        .from("articles")
        .select(
          `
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
          `
        )
        .eq("slug", params.slug)
        .single(),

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

  if (article.cover_image_id) {
    const { data: media } = await supabase
      .from("media")
      .select("storage_path, alt_text, caption, credit")
      .eq("id", article.cover_image_id)
      .single();

    if (media?.storage_path) {
      coverUrl = supabase.storage
        .from("article-images")
        .getPublicUrl(media.storage_path).data.publicUrl;
      coverAlt = media.alt_text ?? null;
      coverCredit = media.credit ?? null;
      coverCaption = media.caption ?? null;
    }
  }

  const existing: ExistingArticle = {
    ...(article as unknown as ExistingArticle),
    cover_url: coverUrl,
    cover_alt: coverAlt,
    cover_credit: coverCredit,
    cover_caption: coverCaption,
  };

  return (
    <div className="pj-page pj-page-wide pj-editor-page">
      <header className="pj-page-head">
        <p className="admin-eyebrow">
          EDIT ·{" "}
          {(article as { status: string }).status.toUpperCase()}
        </p>

        <h1>Edit article</h1>
        <p className="pj-page-sub">
          Autosave is on. Press <kbd>⌘S</kbd> to save, <kbd>⌘↵</kbd> to publish.
        </p>
      </header>

      <ArticleForm
        mode="edit"
        authors={(authors ?? []) as Option[]}
        categories={(categories ?? []) as Option[]}
        article={existing}
      />
    </div>
  );
}
