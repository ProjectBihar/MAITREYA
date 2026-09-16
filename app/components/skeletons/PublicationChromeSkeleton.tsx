import { Sk, SkBlock, SkLine } from "./SkeletonPrimitives";

export function PublicationHeaderSkeleton() {
  return (
    <header className="publication-header pj-skeleton-header">
      <SkBlock className="pj-skeleton-menu" style={{ width: 44, height: 44 }} />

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
      className="publication-footer pj-skeleton-footer"
      aria-hidden="true"
    >
      <div className="publication-footer-inner publication-width">
        <div className="publication-footer-heading">
          <SkLine width="min(470px, 100%)" height={70} />
          <SkLine width="min(260px, 100%)" height={22} />
        </div>
        <div className="publication-footer-directory">
          {[0, 1, 2].map((column) => (
            <div className="publication-footer-nav" key={column}>
              <SkLine width={72} height={11} />
              <SkLine width="80%" height={18} />
              <SkLine width="65%" height={18} />
              <SkLine width="72%" height={18} />
            </div>
          ))}
        </div>
        <div className="publication-footer-bottom">
          <SkLine width={130} height={12} />
          <SkLine width={100} height={12} />
        </div>
      </div>
    </footer>
  );
}
