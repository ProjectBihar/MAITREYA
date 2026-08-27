import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { createPublicClient } from "../../../lib/supabase/public";
import { BASE_URL } from "../../../lib/site";
import { serializeJsonLd } from "../../../lib/json-ld";
import { authorPublicPath } from "../../../lib/author-url";
import { formatArticleLabel } from "../../../lib/article-format";
import { readingTimeMinutes } from "../../../lib/content-model";
import { getPublishedArticle } from "../../../lib/public-article";
import { makePublicUrl } from "../../../lib/storage-url";
import type { Author, Category, Media } from "../../../lib/types";

export default async function ArticleIntro({ slug }: { slug: string }) {
  const article = await getPublishedArticle(slug);

  if (!article) {
    notFound();
  }

  const supabase = createPublicClient();

  const [{ data: author }, { data: category }, { data: coverImage }] =
    await Promise.all([
      article.author_id
        ? supabase
            .from("authors")
            .select("id, name, bio, avatar_url, slug")
            .eq("id", article.author_id)
            .single()
        : Promise.resolve({ data: null as Author | null }),
      article.category_id
        ? supabase
            .from("categories")
            .select("id, name, slug")
            .eq("id", article.category_id)
            .single()
        : Promise.resolve({ data: null as Category | null }),
      article.cover_image_id
        ? supabase
            .from("media")
            .select("id, filename, storage_path, alt_text, caption, credit")
            .eq("id", article.cover_image_id)
            .single()
        : Promise.resolve({ data: null as Media | null }),
    ]);

  const typedAuthor = (author ?? null) as Author | null;
  const typedCategory = (category ?? null) as Category | null;
  const typedCover = (coverImage ?? null) as Media | null;
  const coverImageUrl = makePublicUrl(
    supabase,
    typedCover?.storage_path ?? null
  );

  const authorName = typedAuthor?.name ?? "MAITREYA";
  const categoryName = typedCategory?.name ?? "Bihar’s Future";
  const seoDescription =
    (article.meta_description?.trim() || article.subtitle) ?? undefined;
  const readMinutes = readingTimeMinutes(article.content);
  const correctionDate = article.updated_at
    ? new Date(article.updated_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            headline: article.title,
            description: seoDescription,
            author: typedAuthor
              ? [
                  {
                    "@type": "Person",
                    name: typedAuthor.name,
                    url: `${BASE_URL}${authorPublicPath({
                      slug: typedAuthor.slug,
                      name: typedAuthor.name,
                    })}`,
                  },
                ]
              : [{ "@type": "Organization", name: "MAITREYA" }],
            publisher: {
              "@type": "Organization",
              name: "MAITREYA",
              url: BASE_URL,
              logo: {
                "@type": "ImageObject",
                url: `${BASE_URL}/icon.svg`,
              },
            },
            datePublished: article.published_at ?? undefined,
            ...(article.updated_at ? { dateModified: article.updated_at } : {}),
            url: `${BASE_URL}/journal/${article.slug}`,
            ...(coverImageUrl ? { image: coverImageUrl } : {}),
          }),
        }}
      />

      <section className="article-intro publication-width">
        <div className="article-intro-copy">
          <h1>{article.title}</h1>

          {article.subtitle && (
            <p className="article-subtitle">{article.subtitle}</p>
          )}

          {article.corrected_note && (
            <p className="article-correction">
              <strong>Correction</strong> ({correctionDate ?? "updated"}):{" "}
              {article.corrected_note}
            </p>
          )}
        </div>

        <div className="article-art">
          {coverImageUrl ? (
            <Image
              src={coverImageUrl}
              alt={typedCover?.alt_text ?? article.title}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 900px"
              style={{ objectFit: "cover" }}
            />
          ) : (
            <span>{"MAITREYA \u00b7 2026"}</span>
          )}
        </div>

        {coverImageUrl && (typedCover?.caption || typedCover?.credit) && (
          <div className="article-image-meta article-intro-meta">
            <span className="article-image-caption">
              {typedCover.caption ?? ""}
            </span>
            <span className="article-image-credit">
              {typedCover.credit ?? ""}
            </span>
          </div>
        )}
      </section>

      <section className="article-meta">
        <p>
          BY{" "}
          {typedAuthor?.slug ? (
            <Link href={`/authors/${typedAuthor.slug}`}>
              {authorName.toUpperCase()}
            </Link>
          ) : (
            authorName.toUpperCase()
          )}
        </p>

        {article.published_at && (
          <p>
            <time dateTime={article.published_at}>
              {new Date(article.published_at).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </time>
          </p>
        )}

        <p aria-label="Reading time">{readMinutes} min read</p>
      </section>

      <p className="article-stance publication-width">
        {formatArticleLabel(article.format).toUpperCase()} ·{" "}
        {categoryName.toUpperCase()}
      </p>
    </>
  );
}
