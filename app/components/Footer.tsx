import Link from "next/link";
import { BASE_URL } from "../../lib/site";
import { getPublicSections } from "../../lib/taxonomy";

const PARENT_URL = "https://projectbihar.org/";

export default async function Footer() {
  const sections = await getPublicSections();

  return (
    <footer className="publication-footer">
      <div className="publication-footer-inner publication-width">
        <div className="publication-footer-heading">
          <Link href="/" className="publication-footer-wordmark" aria-label="MAITREYA home">
            MAITREYA
          </Link>
          <p>Ideas, evidence, and stories for Bihar&apos;s next chapter.</p>
        </div>

        <div className="publication-footer-directory">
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
              <li><a href={`${BASE_URL}/rss.xml`}>RSS</a></li>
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
        </div>

        <div className="publication-footer-bottom">
          <div className="footer-bottom-left">
            <small>© {new Date().getFullYear()} MAITREYA</small>
            <nav aria-label="Policies">
              <Link href="/privacy">Privacy</Link>
              <Link href="/ethics">Ethics</Link>
            </nav>
          </div>
          <p className="footer-parent">
            <a href={PARENT_URL} target="_blank" rel="noopener noreferrer">
              A PrōjectBihar initiative
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
