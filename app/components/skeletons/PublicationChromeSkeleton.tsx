import { Sk, SkBlock, SkLine } from "./SkeletonPrimitives";

export function PublicationHeaderSkeleton() {
  return (
    <header className="publication-header pj-skeleton-header">
      <SkBlock className="pj-skeleton-menu" style={{ width: 28, height: 28 }} />

      <SkLine width={120} height={34} className="pj-skeleton-logo" />

      <div className="publication-actions">
        <SkLine width={56} height={28} className="pj-skeleton-follow" />
      </div>
    </header>
  );
}

export function PublicationFooterSkeleton() {
  return (
    <footer
      className="publication-footer publication-width pj-skeleton-footer"
      aria-hidden="true"
    >
      <div className="publication-footer-brand">
        <SkLine width={180} height={43} />
        <SkLine width="min(260px, 100%)" height={14} />
        <SkLine width={200} height={12} />
      </div>

      <div className="publication-footer-nav">
        <SkLine width={72} height={11} />
        <SkLine width="100%" height={12} />
        <SkLine width="88%" height={12} />
        <SkLine width="76%" height={12} />
      </div>

      <div className="publication-footer-nav">
        <SkLine width={72} height={11} />
        <SkLine width="100%" height={12} />
        <SkLine width="88%" height={12} />
        <SkLine width="76%" height={12} />
      </div>

      <div className="publication-footer-follow">
        <SkLine width={56} height={11} />
        <SkLine width={88} height={14} />
      </div>
    </footer>
  );
}
