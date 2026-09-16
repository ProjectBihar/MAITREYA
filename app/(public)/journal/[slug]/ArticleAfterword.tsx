import { notFound } from "next/navigation";
import { getPublishedArticle } from "../../../../lib/public-article";
import { fetchRelatedStories } from "../../../../lib/related-stories";
import NewsletterForm from "../../../components/NewsletterForm";
import StoryGrid from "../../../components/StoryGrid";

export default async function ArticleAfterword({ slug }: { slug: string }) {
  const article = await getPublishedArticle(slug);

  if (!article) {
    notFound();
  }

  const moreStories = await fetchRelatedStories(article);

  return (
    <>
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
    </>
  );
}
