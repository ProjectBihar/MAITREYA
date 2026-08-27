import Link from "next/link";
import { getPublicSections } from "../../lib/taxonomy";
import PublicMenu from "./PublicMenu";

/**
 * Shared public masthead. Sections live in the hamburger menu;
 * Follow is the only action in the right slot.
 */
export default async function PublicHeader({
  backHref,
}: {
  /** When set, the left slot links back instead of opening the menu. */
  backHref?: string;
}) {
  const sections = backHref ? [] : await getPublicSections();

  return (
    <header className="publication-header">
      {backHref ? (
        <Link
          href={backHref}
          className="menu-button"
          aria-label="Back"
        >
          ←
        </Link>
      ) : (
        <PublicMenu sections={sections} />
      )}

      <Link
        href="/"
        className="publication-logo"
        aria-label="MAITREYA home"
      >
        MAITREYA
      </Link>

      <div className="publication-actions">
        <a
          href="https://x.com/ProjectBihar"
          target="_blank"
          rel="noopener noreferrer"
        >
          Follow
        </a>
      </div>
    </header>
  );
}
