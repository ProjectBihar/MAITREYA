import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import { renderArticleContent } from "../../../../lib/render-content";
import { readingTimeMinutes } from "../../../../lib/content-model";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PreviewPageProps = {
  params: {
    id: string;
  };
};

type Article = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  author_id: string;
  category_id: string;
  status: string;
  content: unknown;
  published_at: string | null;
};

type CoverImage = {
  id: string;
  filename: string;
  storage_path: string;
  alt_text: string | null;
  caption: string | null;
  credit: string | null;
  public_url: string;
};

export default async function ArticlePreviewPage({
  params,
}: PreviewPageProps) {
  const supabase = createClient();

  const { data: article, error: articleError } =
    await supabase
      .from("articles")
      .select(
        `
          id,
          title,
          subtitle,
          slug,
          author_id,
          category_id,
          status,
          content,
          published_at
        `
      )
      .eq("id", params.id)
      .single();

  if (articleError || !article) {
    notFound();
  }

  const typedArticle = article as Article;

  const [{ data: author }, { data: category }] =
    await Promise.all([
      supabase
        .from("authors")
        .select("id, name")
        .eq("id", typedArticle.author_id)
        .single(),

      supabase
        .from("categories")
        .select("id, name, slug")
        .eq("id", typedArticle.category_id)
        .single(),
    ]);

  let coverImage: CoverImage | null = null;

  const { data: articleWithCover } = await supabase
    .from("articles")
    .select("cover_image_id")
    .eq("id", typedArticle.id)
    .single();

  const coverImageId =
    articleWithCover?.cover_image_id ?? null;

  if (coverImageId) {
    const { data: media } = await supabase
      .from("media")
      .select(
        `
          id,
          filename,
          storage_path,
          alt_text,
          caption,
          credit
        `
      )
      .eq("id", coverImageId)
      .single();

    if (media) {
      const { data: publicUrlData } =
        supabase.storage
          .from("article-images")
          .getPublicUrl(media.storage_path);

      coverImage = {
        id: media.id,
        filename: media.filename,
        storage_path: media.storage_path,
        alt_text: media.alt_text,
        caption: media.caption,
        credit: media.credit,
        public_url: publicUrlData.publicUrl,
      };
    }
  }

  /*
   * Shared dual-format renderer — identical output to the
   * public article page by construction.
   */
  const renderedContent = await renderArticleContent(
    typedArticle.content,
    supabase
  );

  const readMinutes = readingTimeMinutes(
    typedArticle.content
  );

  const formattedDate = typedArticle.published_at
    ? new Date(typedArticle.published_at).toLocaleDateString(
        "en-GB",
        {
          day: "numeric",
          month: "long",
          year: "numeric",
        }
      )
    : "Not yet published";

  return (
    <main className="article-page">
      <div
        style={{
          width: "100%",
          background: "#151515",
          color: "#fff",
          padding: "12px 16px",
          textAlign: "center",
          fontSize: "12px",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
        }}
      >
        Preview · {typedArticle.status}
      </div>

      <header className="publication-header">
        <Link
          href={`/admin/edit/${typedArticle.slug}`}
          className="publication-logo"
          aria-label="Back to article editor"
        >
          Project Bihar Journal
        </Link>

        <div className="publication-actions">
          <Link href={`/admin/edit/${typedArticle.slug}`}>
            Back to editor
          </Link>
        </div>
      </header>

      <main className="publication-width">
        <article>
          <header className="article-intro">
            <div>
              <p className="kicker">
                {category?.name
                  ? category.name.toUpperCase()
                  : "PROJECT BIHAR JOURNAL"}
              </p>

              <h1>{typedArticle.title}</h1>

              {typedArticle.subtitle && (
                <p className="article-subtitle">
                  {typedArticle.subtitle}
                </p>
              )}

              <div className="article-byline">
                <span>
                  BY {author?.name ?? "PROJECT BIHAR"}
                </span>

                <span>{formattedDate}</span>

                <span aria-label="Reading time">
                  {readMinutes} min read
                </span>
              </div>
            </div>

            {coverImage && (
              <figure className="article-art">
                <img
                  src={coverImage.public_url}
                  alt={
                    coverImage.alt_text ??
                    typedArticle.title
                  }
                />

                {(coverImage.caption || coverImage.credit) && (
                  <figcaption className="article-image-meta">
                    <span className="article-image-caption">
                      {coverImage.caption ?? ""}
                    </span>

                    <span className="article-image-credit">
                      {coverImage.credit ?? ""}
                    </span>
                  </figcaption>
                )}
              </figure>
            )}
          </header>

          <div className="article-body">
            {renderedContent ?? (
              <p className="intro-paragraph">
                This article is being prepared for publication.
              </p>
            )}
          </div>
        </article>
      </main>
    </main>
  );
}
