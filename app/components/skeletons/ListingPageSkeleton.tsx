import { PublicationFooterSkeleton, PublicationHeaderSkeleton } from "./PublicationChromeSkeleton";
import { SkBlock, SkLine } from "./SkeletonPrimitives";
import { StoryGridSkeleton } from "./StoryGridSkeleton";

export function ListingPageSkeleton({
  label = "Loading",
  showBio = false,
  showSearch = false,
}: {
  label?: string;
  showBio?: boolean;
  showSearch?: boolean;
}) {
  return (
    <main
      id="main-content"
      className="pj-skeleton-page"
      aria-busy="true"
      aria-label={label}
    >
      <PublicationHeaderSkeleton />

      <section className="publication-width pj-archive-head">
        <SkLine width={88} height={11} />
        <h1>
          <SkLine width="min(420px, 72%)" height={38} />
        </h1>

        {showBio && (
          <SkLine width="min(520px, 100%)" height={16} style={{ marginTop: 12 }} />
        )}

        {showSearch && (
          <div className="pj-search-form pj-skeleton-search-form">
            <SkBlock className="pj-skeleton-search-input" />
            <SkBlock className="pj-skeleton-search-button" />
          </div>
        )}

        <SkLine width={160} height={14} style={{ marginTop: 14 }} />
      </section>

      <div className="publication-width">
        <StoryGridSkeleton count={6} />

        <nav className="pj-pager pj-skeleton-pager" aria-hidden="true">
          <SkLine width={88} height={36} />
          <SkLine width={120} height={14} />
          <SkLine width={88} height={36} />
        </nav>
      </div>

      <PublicationFooterSkeleton />
    </main>
  );
}
