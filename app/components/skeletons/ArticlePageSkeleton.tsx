import { PublicationFooterSkeleton, PublicationHeaderSkeleton } from "./PublicationChromeSkeleton";
import { Sk, SkBlock, SkLine } from "./SkeletonPrimitives";
import { StoryGridSkeleton } from "./StoryGridSkeleton";

export function ArticleIntroSkeleton() {
  return (
    <>
      <section className="article-intro publication-width" aria-busy="true">
        <div className="article-intro-copy">
          <h1>
            <SkLine width="88%" height={48} style={{ margin: "0 auto" }} />
            <SkLine width="72%" height={48} style={{ margin: "10px auto 0" }} />
          </h1>
          <SkLine
            width="min(360px, 88%)"
            height={18}
            style={{ margin: "18px auto 0" }}
          />
        </div>

        <SkBlock className="article-art pj-skeleton-article-art" />
      </section>

      <section className="article-meta">
        <SkLine width={180} height={17} style={{ margin: "0 auto" }} />
        <SkLine width={140} height={17} style={{ margin: "8px auto 0" }} />
        <SkLine width={96} height={17} style={{ margin: "8px auto 0" }} />
      </section>

      <SkLine width={160} height={11} style={{ margin: "0 auto 28px" }} />
    </>
  );
}

export function ArticleBodySkeleton() {
  return (
    <>
      <article
        className="article-body pj-skeleton-article-body"
        id="article-content"
        tabIndex={-1}
      >
        <SkLine width="100%" height={21} />
        <SkLine width="100%" height={21} style={{ marginTop: 26 }} />
        <SkLine width="96%" height={21} style={{ marginTop: 26 }} />
        <SkLine width="100%" height={21} style={{ marginTop: 26 }} />
        <SkLine width="88%" height={21} style={{ marginTop: 26 }} />
        <SkLine width="42%" height={28} style={{ marginTop: 40 }} />
        <SkLine width="100%" height={21} style={{ marginTop: 26 }} />
        <SkLine width="100%" height={21} style={{ marginTop: 26 }} />
        <SkLine width="72%" height={21} style={{ marginTop: 26 }} />
      </article>

      <div className="share-row pj-skeleton-share-row" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <Sk key={index} className="share-btn pj-skeleton-share-btn" />
        ))}
      </div>
    </>
  );
}

export function ArticleAfterwordSkeleton() {
  return (
    <>
      <div className="article-subscribe-divider" aria-hidden="true" />

      <section className="article-subscribe" aria-busy="true">
        <SkLine width={140} height={12} style={{ margin: "0 auto" }} />
        <h2>
          <SkLine width="min(320px, 90%)" height={28} style={{ margin: "16px auto 0" }} />
        </h2>
        <div className="pj-skeleton-newsletter-form article-subscribe-form">
          <SkBlock className="pj-skeleton-subscribe-input" />
          <SkBlock className="pj-skeleton-subscribe-button" />
        </div>
      </section>

      <section className="more-stories">
        <h2 className="more-stories-label">
          <SkLine width={180} height={13} style={{ margin: "0 auto" }} />
        </h2>
        <div className="publication-width">
          <StoryGridSkeleton count={3} />
        </div>
      </section>
    </>
  );
}

export function ArticlePageSkeleton() {
  return (
    <main
      id="main-content"
      className="pj-skeleton-page"
      aria-busy="true"
      aria-label="Loading article"
    >
      <PublicationHeaderSkeleton />
      <ArticleIntroSkeleton />
      <ArticleBodySkeleton />
      <ArticleAfterwordSkeleton />
      <PublicationFooterSkeleton />
    </main>
  );
}
