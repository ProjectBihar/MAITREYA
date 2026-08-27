import { PublicationFooterSkeleton, PublicationHeaderSkeleton } from "./PublicationChromeSkeleton";
import { SkBlock, SkLine } from "./SkeletonPrimitives";
import { StoryGridSkeleton } from "./StoryGridSkeleton";

export function HomePageSkeleton() {
  return (
    <main
      id="main-content"
      className="pj-skeleton-page"
      aria-busy="true"
      aria-label="Loading homepage"
    >
      <PublicationHeaderSkeleton />

      <section className="lead-story publication-width">
        <article className="lead-copy">
          <SkLine width={140} height={11} className="pj-skeleton-kicker" />
          <h1 className="pj-skeleton-lead-title">
            <SkLine width="88%" height={52} />
            <SkLine width="72%" height={52} style={{ marginTop: 10 }} />
          </h1>
          <SkLine width={120} height={14} />
          <SkLine width="min(420px, 100%)" height={18} style={{ marginTop: 22 }} />
          <SkLine width="min(360px, 100%)" height={18} style={{ marginTop: 8 }} />
        </article>

        <SkBlock className="lead-art pj-skeleton-lead-art" />
      </section>

      <section className="home-featured-set publication-width">
        <p className="home-issue-label">
          <SkLine width={120} height={13} style={{ margin: "0 auto" }} />
        </p>
        <StoryGridSkeleton count={3} className="story-grid--issue" />
      </section>

      <section className="home-archive-cta publication-width">
        <SkLine width={180} height={40} style={{ margin: "0 auto" }} />
      </section>

      <section className="newsletter newsletter-quiet" id="letter">
        <SkLine width={88} height={16} style={{ margin: "0 auto 12px" }} />
        <h2 className="pj-skeleton-letter-head">
          <SkLine width="min(360px, 90%)" height={32} style={{ margin: "0 auto" }} />
        </h2>
        <div className="pj-skeleton-newsletter-form">
          <SkBlock className="pj-skeleton-newsletter-input" />
          <SkBlock className="pj-skeleton-newsletter-button" />
        </div>
      </section>

      <PublicationFooterSkeleton />
    </main>
  );
}
