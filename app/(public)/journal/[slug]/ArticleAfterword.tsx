import { notFound } from "next/navigation";
import { getPublishedArticle } from "../../../../lib/public-article";
import { fetchRelatedStories } from "../../../../lib/related-stories";
import { getRequestLocale } from "../../../../lib/i18n/server";
import { t } from "../../../../lib/i18n";
import NewsletterForm from "../../../components/NewsletterForm";
import StoryGrid from "../../../components/StoryGrid";

export default async function ArticleAfterword({ slug }: { slug: string }) {
  const locale = getRequestLocale();
  const article = await getPublishedArticle(slug, locale);

  if (!article) {
    notFound();
  }

  const moreStories = await fetchRelatedStories(article, locale);

  return (
    <>
      <div className="article-subscribe-divider" aria-hidden="true" />

      <section className="article-subscribe">
        <p className="article-subscribe-label">
          {t(locale, "newsletter.kicker")}
        </p>
        <h2>{t(locale, "newsletter.heading")}</h2>
        <NewsletterForm />
      </section>

      {moreStories.length > 0 && (
        <section className="more-stories">
          <h2 className="more-stories-label">
            {t(locale, "article.moreFrom")}
          </h2>

          <div className="publication-width">
            <StoryGrid
              stories={moreStories}
              emptyMessage=""
              variant="home"
              prefetchCount={3}
              locale={locale}
            />
          </div>
        </section>
      )}
    </>
  );
}
