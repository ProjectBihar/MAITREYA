import Link from "next/link";
import { createPublicClient } from "../../lib/supabase/public";
import PublicMenu from "./PublicMenu";

type Section = { id: string; name: string; slug: string };

/**
 * Shared public masthead. Sections live in the hamburger menu;
 * Follow is the only action in the right slot.
 *
 * Uses the cookie-free public client so pages that render this
 * header remain ISR-cacheable.
 */
export default async function PublicHeader({
  backHref,
}: {
  /** When set, the left slot links back instead of opening the menu. */
  backHref?: string;
}) {
  let sections: Section[] = [];

  if (!backHref) {
    const supabase = createPublicClient();

    const { data: categories } = await supabase
      .from("categories")
      .select("id, name, slug")
      .order("name");

    sections = ((categories ?? []) as Section[]).filter((s) => s.slug);
  }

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
