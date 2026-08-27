import Link from "next/link";
import { createPublicClient } from "../../lib/supabase/public";

type Section = { id: string; name: string; slug: string };

/**
 * Shared public masthead. The menu button is now a real, JS-free
 * dropdown (<details>) listing sections + archive + search —
 * replacing the historically dead button (TD-11).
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
  const supabase = createPublicClient();

  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, slug")
    .order("name");

  const sections = ((categories ?? []) as Section[]).filter((s) => s.slug);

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
        <details className="pj-menu">
          <summary
            className="menu-button"
            aria-label="Open menu"
          >
            <i />
            <i />
            <i />
          </summary>

          <nav className="pj-menu-panel" aria-label="Site">
            <p className="pj-menu-label">Sections</p>

            {sections.map((section) => (
              <Link
                key={section.id}
                href={`/journal/category/${section.slug}`}
              >
                {section.name}
              </Link>
            ))}

            <hr />

            <Link href="/journal">Archive</Link>
            <Link href="/search">Search</Link>
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </details>
      )}

      <Link
        href="/"
        className="publication-logo"
        aria-label="MAITREYA home"
      >
        MAITREYA
      </Link>

      <div className="publication-actions">
        {sections.length > 0 && (
          <nav className="masthead-nav" aria-label="Sections">
            {sections.slice(0, 4).map((section) => (
              <Link
                key={section.id}
                href={`/journal/category/${section.slug}`}
              >
                {section.name}
              </Link>
            ))}
          </nav>
        )}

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
