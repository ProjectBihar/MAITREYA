import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import { renderArticleContentSplit } from "../../../../lib/render-content";
import { readingTimeMinutes } from "../../../../lib/content-model";
import { formatArticleLabel } from "../../../../lib/article-format";
import { authorPublicPath } from "../../../../lib/author-url";
import { getRailBio, AuthorBioText } from "../../../../lib/article-bio";
import { fetchRelatedStories } from "../../../../lib/related-stories";
import type { Article } from "../../../../lib/types";
import type { PublicAuthor } from "../../../../lib/authors";
import ShareButtons from "../../../components/ShareButtons";
import NewsletterForm from "../../../components/NewsletterForm";
import StoryGrid from "../../../components/StoryGrid";
import ReadingProgress from "../../../components/ReadingProgress";
import Footer from "../../../components/Footer";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PreviewPageProps = {
  params: {
    id: string;
  };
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
          published_at,
          format,
          corrected_note,
          updated_at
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
        .select("id, name, bio, short_bio, avatar_url, slug")
        .eq("id", typedArticle.author_id)
        .single(),

      supabase
        .from("categories")
        .select("id, name, slug")
        .eq("id", typedArticle.category_id)
        .single(),
    ]);

  const typedAuthor = (author ?? null) as PublicAuthor | null;
  const categoryName = (category?.name as string | undefined) ?? "Bihar’s Future";
  const authorName = typedAuthor?.name ?? "MAITREYA";
  const formatLabel = formatArticleLabel(typedArticle.format);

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
   * Same split renderer as the public article page, so the opening
   * paragraph sits beside the author bio rail exactly like live.
   */
  const { opening, rest } = typedArticle.content
    ? await renderArticleContentSplit(typedArticle.content, supabase)
    : { opening: null, rest: null };

  const readMinutes = readingTimeMinutes(
    typedArticle.content
  );

  const correctionDate = typedArticle.updated_at
    ? new Date(typedArticle.updated_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  const rail = typedAuthor
    ? getRailBio(typedAuthor)
    : { text: "", truncated: false };
  const railText = rail.text;
  const showBioAside = Boolean(railText && opening);

  const moreStories = await fetchRelatedStories({
    id: typedArticle.id,
    category_id: typedArticle.category_id,
  });

  return (
    <main id="main-content">
      <div
        className="admin-preview-banner"
      >
        Preview {"\u00B7"} {typedArticle.status}
      </div>

      <ReadingProgress />

      <header className="publication-header">
        <span className="header-spacer" aria-hidden="true" />

        <Link
          href={`/admin/edit/${typedArticle.slug}`}
          className="publication-logo"
          aria-label="Back to article editor"
        >
          MAITREYA
        </Link>

        <div className="publication-actions">
          <Link href={`/admin/edit/${typedArticle.slug}`}>
            Back to editor
          </Link>
        </div>
      </header>

      <section className="article-intro publication-width">
        <div className="article-intro-copy">
          <p className="article-stance">
            {formatLabel.toUpperCase()} · {categoryName.toUpperCase()}
          </p>

          <h1>{typedArticle.title}</h1>

          {typedArticle.subtitle && (
            <p className="article-subtitle">
              {typedArticle.subtitle}
            </p>
          )}

          {typedArticle.corrected_note && (
            <p className="article-correction">
              <strong>Correction</strong> ({correctionDate ?? "updated"}):{" "}
              {typedArticle.corrected_note}
            </p>
          )}

          <div className="article-meta">
            <p>
              BY{" "}
              {typedAuthor ? (
                <Link href={authorPublicPath(typedAuthor)}>
                  {authorName.toUpperCase()}
                </Link>
              ) : (
                authorName.toUpperCase()
              )}
            </p>

            {typedArticle.published_at && (
              <p>
                <time dateTime={typedArticle.published_at}>
                  {new Date(typedArticle.published_at).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </time>
              </p>
            )}

            <p aria-label="Reading time">{readMinutes} min read</p>
          </div>
        </div>

        <div className="article-art-column">
          <div className="article-art">
            {coverImage ? (
              <Image
                src={coverImage.public_url}
                alt={coverImage.alt_text ?? typedArticle.title}
                fill
                priority
                sizes="(max-width: 900px) 100vw, 900px"
                style={{ objectFit: "cover" }}
              />
            ) : (
              <span>{"MAITREYA \u00b7 2026"}</span>
            )}
          </div>

          {coverImage && (coverImage.caption || coverImage.credit) && (
            <div className="article-image-meta article-intro-meta">
              <span className="article-image-caption">
                {coverImage.caption ?? ""}
              </span>
              <span className="article-image-credit">
                {coverImage.credit ?? ""}
              </span>
            </div>
          )}
        </div>
      </section>

      <article id="article-content" tabIndex={-1} className="article-body">
        {showBioAside && typedAuthor ? (
          <div className="article-opening-row">
            <div className="article-opening-text">{opening}</div>
            <aside className="article-author-bio" aria-label="About the author">
              <AuthorBioText author={typedAuthor} bioText={railText} truncated={rail.truncated} />
            </aside>
          </div>
        ) : (
          opening
        )}

        {rest}

        {railText && typedAuthor && (
          <aside
            className="article-author-bio-inline"
            aria-label="About the author"
          >
            <p className="article-author-bio-label">About the author</p>
            <AuthorBioText author={typedAuthor} bioText={railText} truncated={rail.truncated} />
          </aside>
        )}

        {!opening && !rest && (
          <p className="intro-paragraph">
            This article is being prepared for publication.
          </p>
        )}
      </article>

      <ShareButtons slug={typedArticle.slug} title={typedArticle.title} />

      <div className="article-subscribe-divider" aria-hidden="true" />

      <section className="article-subscribe">
        <p className="article-subscribe-label">STAY WITH MAITREYA</p>
        <h2>A thoughtful dispatch from MAITREYA.</h2>
        <NewsletterForm />
      </section>

      {moreStories.length > 0 && (
        <section className="more-stories">
          <h2 className="more-stories-label">MORE FROM MAITREYA</h2>

          <div className="publication-width">
            <StoryGrid
              stories={moreStories}
              emptyMessage=""
              variant="home"
              prefetchCount={3}
            />
          </div>
        </section>
      )}

      <Footer />
    </main>
  );
}
