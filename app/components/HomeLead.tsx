import Image from "next/image";
import PrefetchOnHoverLink from "./PrefetchOnHoverLink";
import { authorPublicPath } from "../../lib/author-url";
import { t, type Locale } from "../../lib/i18n";
import type { ArticleWithData } from "../../lib/types";

export default function HomeLead({
  article,
  locale = "en",
}: {
  article: ArticleWithData;
  locale?: Locale;
}) {
  const articleHref = `/journal/${article.slug}`;
  const authorHref = authorPublicPath({
    slug: article.authorSlug,
    name: article.authorName,
  });

  return (
    <section className="lead-story publication-width">
      <article className="lead-copy">
        <p className="kicker">
          {t(locale, "home.featureKicker")} · {article.categoryName.toUpperCase()}
        </p>

        <h1 lang={article.translationLocale ?? locale}>
          <PrefetchOnHoverLink href={articleHref} prefetch>
            {article.title}
          </PrefetchOnHoverLink>
        </h1>

        <p className="lead-byline">
          {t(locale, "home.by")}{" "}
          {article.authorSlug !== "maitreya" ? (
            <PrefetchOnHoverLink href={authorHref} prefetch={false}>
              {article.authorName.toUpperCase()}
            </PrefetchOnHoverLink>
          ) : (
            article.authorName.toUpperCase()
          )}
        </p>

        <p className="lead-summary" lang={article.translationLocale ?? locale}>
          {article.subtitle ?? t(locale, "site.tagline")}
        </p>
      </article>

      <PrefetchOnHoverLink
        className="lead-art"
        href={articleHref}
        prefetch
        aria-label={t(locale, "home.readAria", { title: article.title })}
      >
        {article.coverImageUrl && (
          <Image
            src={article.coverImageUrl}
            alt={article.coverImageAlt}
            fill
            priority
            sizes="(max-width: 900px) 100vw, 720px"
            style={{ objectFit: "cover" }}
          />
        )}

        {!article.coverImageUrl && <span>MAITREYA</span>}
      </PrefetchOnHoverLink>
    </section>
  );
}
