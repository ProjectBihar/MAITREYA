import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BASE_URL } from "../../../../lib/site";
import { serializeJsonLd } from "../../../../lib/json-ld";
import { authorPublicPath } from "../../../../lib/author-url";
import { getArticleIntroData } from "../../../../lib/article-page";
import { getRequestLocale } from "../../../../lib/i18n/server";
import {
  LOCALE_META,
  formatReadTime,
  t,
} from "../../../../lib/i18n";

export default async function ArticleIntro({ slug }: { slug: string }) {
  const locale = getRequestLocale();
  const data = await getArticleIntroData(slug, locale);

  if (!data) {
    notFound();
  }

  const {
    article,
    author,
    cover,
    coverCaption,
    coverImageUrl,
    authorName,
    categoryName,
    readMinutes,
    seoDescription,
    publishedDateLabel,
    correctionDate,
    formatLabel,
    contentLocale,
    isFallbackEnglish,
    translationCredit,
  } = data;

  const rightsLabel =
    translationCredit?.rightsStatus === "public_domain"
      ? t(locale, "credit.rightsPublicDomain")
      : translationCredit?.rightsStatus === "permission_received"
        ? t(locale, "credit.rightsPermissionReceived")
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
            inLanguage: contentLocale,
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

          {isFallbackEnglish && (
            <p className="article-fallback-note" role="note">
              {t(locale, "article.fallbackNote", {
                language: LOCALE_META[locale].label,
              })}
            </p>
          )}

          <h1 lang={contentLocale}>{article.title}</h1>

          {article.subtitle && (
            <p className="article-subtitle" lang={contentLocale}>
              {article.subtitle}
            </p>
          )}

          {article.corrected_note && (
            <p className="article-correction" lang={contentLocale}>
              <strong>{t(locale, "article.correction")}</strong> (
              {correctionDate ?? t(locale, "article.updated")}):{" "}
              {article.corrected_note}
            </p>
          )}

          <div className="article-meta">
            <p>
              {t(locale, "home.by")}{" "}
              {author ? (
                <Link href={authorPublicPath(author)}>
                  {authorName.toUpperCase()}
                </Link>
              ) : (
                authorName.toUpperCase()
              )}
            </p>

            {publishedDateLabel && article.published_at && (
              <p>
                <time dateTime={article.published_at}>
                  {publishedDateLabel}
                </time>
              </p>
            )}

            <p aria-label={t(locale, "article.readingTimeAria")}>
              {formatReadTime(readMinutes, locale)}
            </p>
          </div>

          {translationCredit && (
            <aside
              className="article-translation-credit"
              aria-label={t(locale, "credit.heading")}
              lang={contentLocale}
            >
              <p className="article-translation-credit-label">
                {t(locale, "credit.heading")}
              </p>
              <dl>
                {translationCredit.originalTitle && (
                  <>
                    <dt>{t(locale, "credit.originalTitle")}</dt>
                    <dd>{translationCredit.originalTitle}</dd>
                  </>
                )}
                {translationCredit.originalAuthor && (
                  <>
                    <dt>{t(locale, "credit.originalAuthor")}</dt>
                    <dd>{translationCredit.originalAuthor}</dd>
                  </>
                )}
                {translationCredit.translator && (
                  <>
                    <dt>{t(locale, "credit.translator")}</dt>
                    <dd>{translationCredit.translator}</dd>
                  </>
                )}
                {translationCredit.sourceUrl && (
                  <>
                    <dt>{t(locale, "credit.source")}</dt>
                    <dd>
                      <a
                        href={translationCredit.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {translationCredit.sourceUrl}
                      </a>
                    </dd>
                  </>
                )}
                {rightsLabel && (
                  <>
                    <dt>{t(locale, "credit.rights")}</dt>
                    <dd>{rightsLabel}</dd>
                  </>
                )}
              </dl>
            </aside>
          )}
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

          {coverImageUrl && (coverCaption || cover?.credit) && (
            <div className="article-image-meta article-intro-meta">
              <span className="article-image-caption" lang={contentLocale}>
                {coverCaption ?? ""}
              </span>
              <span className="article-image-credit">
                {cover?.credit ?? ""}
              </span>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
