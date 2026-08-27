import { SkBlock, SkLine } from "./SkeletonPrimitives";

export function StoryCardSkeleton({
  showArt = true,
}: {
  showArt?: boolean;
}) {
  return (
    <article className="story pj-skeleton-story">
      {showArt && <SkBlock className="pj-skeleton-story-art" />}

      <div className="story-meta">
        <SkLine width={72} height={11} />
      </div>

      <h2 className="pj-skeleton-story-title">
        <SkLine width="92%" height={26} />
        <SkLine width="68%" height={26} style={{ marginTop: 8 }} />
      </h2>

      <p className="story-author">
        <SkLine width={96} height={13} />
      </p>
    </article>
  );
}

export function StoryGridSkeleton({
  count = 6,
  compact = false,
  className = "",
}: {
  count?: number;
  compact?: boolean;
  className?: string;
}) {
  const gridClass = compact
    ? "story-grid compact pj-skeleton-grid"
    : "story-grid pj-skeleton-grid";

  return (
    <div className={`${gridClass} ${className}`.trim()}>
      {Array.from({ length: count }, (_, index) => (
        <StoryCardSkeleton key={index} />
      ))}
    </div>
  );
}
