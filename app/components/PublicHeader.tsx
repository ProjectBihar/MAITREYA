import Link from "next/link";
import { getPublicSections } from "../../lib/taxonomy";
import PublicMenu from "./PublicMenu";
import { ThemeToggle } from "./ThemeToggle";

const PARENT_URL = "https://projectbihar.org/";

/** Shared publication masthead. The full section index lives in the menu. */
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
        <Link href={backHref} className="menu-button" aria-label="Back">
          ←
        </Link>
      ) : (
        <PublicMenu sections={sections} />
      )}

      <Link href="/" className="publication-logo" aria-label="MAITREYA home">
        MAITREYA
      </Link>

      <div className="publication-actions">
        <ThemeToggle />

        <span className="header-divider" aria-hidden="true" />

        <a className="parent-badge" href={PARENT_URL} target="_blank" rel="noopener noreferrer">
          <span className="parent-line">
            <span className="parent-a">A </span>PrōjectBihar
          </span>
          <span className="parent-sub">Initiative</span>
        </a>
      </div>
    </header>
  );
}
