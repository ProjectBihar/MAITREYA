import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BASE_URL } from "../../../../lib/site";
import { serializeJsonLd } from "../../../../lib/json-ld";
import { authorPublicPath } from "../../../../lib/author-url";
import { getArticleIntroData } from "../../../../lib/article-page";

export default async function ArticleIntro({ slug }: { slug: string }) {
  const data = await getArticleIntroData(slug);

  if (!data) {
    notFound();
  }

  const {
    article,
    author,
    cover,
    coverImageUrl,
    authorName,
    categoryName,
    readMinutes,
    seoDescription,
    correctionDate,
    formatLabel,
  } = data;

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
            author: author
              ? [
                  {
                    "@type": "Person",
                    name: author.name,
                    url: `${BASE_URL}${authorPublicPath({
                      slug: author.slug,
                      name: author.name,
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
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": `${BASE_URL}/journal/${article.slug}`,
            },
            ...(coverImageUrl ? { image: coverImageUrl } : {}),
          }),
        }}
      />

      <section className="article-intro publication-width">
        <div className="article-intro-copy">
          <p className="article-stance">
            {formatLabel.toUpperCase()} · {categoryName.toUpperCase()}
          </p>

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

          <div className="article-meta">
            <p>
              BY{" "}
              {author ? (
                <Link href={authorPublicPath(author)}>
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
          </div>
        </div>

        <div className="article-art-column">
          <div className="article-art">
            {coverImageUrl ? (
              <Image
                src={coverImageUrl}
                alt={cover?.alt_text ?? ""}
                fill
                priority
                sizes="(max-width: 900px) 100vw, 900px"
                style={{ objectFit: "cover" }}
              />
            ) : (
              <span>{"MAITREYA \u00b7 2026"}</span>
            )}
          </div>

          {coverImageUrl && (cover?.caption || cover?.credit) && (
            <div className="article-image-meta article-intro-meta">
              <span className="article-image-caption">
                {cover.caption ?? ""}
              </span>
              <span className="article-image-credit">
                {cover.credit ?? ""}
              </span>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
