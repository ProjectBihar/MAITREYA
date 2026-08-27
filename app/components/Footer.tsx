import Link from "next/link";
import { createPublicClient } from "../../lib/supabase/public";
import { BASE_URL } from "../../lib/site";

type Section = { name: string; slug: string };

export default async function Footer() {
  const supabase = createPublicClient();

  const { data: categories } = await supabase
    .from("categories")
    .select("name, slug")
    .order("name");

  const sections = ((categories ?? []) as Section[]).filter((s) => s.slug);

  return (
    <footer className="publication-footer publication-width">
      <div className="publication-footer-brand">
        <div className="publication-logo">MAITREYA</div>
        <p>Ideas, evidence, and stories for Bihar&apos;s next chapter.</p>
        <small>
          © 2026 MAITREYA · <Link href="/privacy">Privacy</Link> ·{" "}
          <Link href="/ethics">Ethics</Link>
        </small>
      </div>

      <nav className="publication-footer-nav" aria-label="Explore">
        <p className="publication-footer-label">Explore</p>
        <ul>
          <li><Link href="/">Home</Link></li>
          <li><Link href="/journal">Archive</Link></li>
          <li><Link href="/search">Search</Link></li>
          <li><Link href="/about">About</Link></li>
          <li><Link href="/masthead">Masthead</Link></li>
          <li><Link href="/contact">Contact</Link></li>
          <li><Link href="/#letter">The letter</Link></li>
          <li>
            <a href={`${BASE_URL}/rss.xml`}>RSS</a>
          </li>
        </ul>
      </nav>

      {sections.length > 0 && (
        <nav className="publication-footer-nav" aria-label="Sections">
          <p className="publication-footer-label">Sections</p>
          <ul>
            {sections.map((section) => (
              <li key={section.slug}>
                <Link href={`/journal/category/${section.slug}`}>
                  {section.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="publication-footer-follow">
        <p className="publication-footer-label">Follow</p>
        <a
          href="https://x.com/ProjectBihar"
          target="_blank"
          rel="noopener noreferrer"
        >
          X / Twitter
        </a>
      </div>
    </footer>
  );
}
