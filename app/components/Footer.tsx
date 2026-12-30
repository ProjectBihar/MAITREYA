import Link from "next/link";
import { BASE_URL } from "../../lib/site";
import { getPublicSections } from "../../lib/taxonomy";
import { getRequestLocale } from "../../lib/i18n/server";
import { t } from "../../lib/i18n";

const PARENT_URL = "https://projectbihar.org/";

export default async function Footer() {
  const locale = getRequestLocale();
  const sections = await getPublicSections(locale);

  return (
    <footer className="publication-footer">
      <div className="publication-footer-inner publication-width">
        <div className="publication-footer-heading">
          <Link
            href="/"
            className="publication-footer-wordmark"
            aria-label={t(locale, "header.homeAria")}
          >
            MAITREYA
          </Link>
          <p>{t(locale, "site.tagline")}</p>
        </div>

        <div className="publication-footer-directory">
          <nav
            className="publication-footer-nav"
            aria-label={t(locale, "footer.explore")}
          >
            <p className="publication-footer-label">{t(locale, "footer.explore")}</p>
            <ul>
              <li><Link href="/">{t(locale, "footer.home")}</Link></li>
              <li><Link href="/journal">{t(locale, "footer.archive")}</Link></li>
              <li><Link href="/search">{t(locale, "footer.search")}</Link></li>
              <li><Link href="/about">{t(locale, "footer.about")}</Link></li>
              <li><Link href="/masthead">{t(locale, "footer.masthead")}</Link></li>
              <li><Link href="/contact">{t(locale, "footer.contact")}</Link></li>
              <li><Link href="/#letter">{t(locale, "footer.theLetter")}</Link></li>
              <li><a href={`${BASE_URL}/rss.xml`}>{t(locale, "footer.rss")}</a></li>
            </ul>
          </nav>

          {sections.length > 0 && (
            <nav
              className="publication-footer-nav"
              aria-label={t(locale, "footer.sections")}
            >
              <p className="publication-footer-label">{t(locale, "footer.sections")}</p>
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
            <p className="publication-footer-label">{t(locale, "footer.follow")}</p>
            <a
              href="https://x.com/ProjectBihar"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t(locale, "footer.xTwitter")}
            </a>
          </div>
        </div>

        <div className="publication-footer-bottom">
          <div className="footer-bottom-left">
            <small>© {new Date().getFullYear()} MAITREYA</small>
            <nav aria-label={t(locale, "footer.policiesAria")}>
              <Link href="/privacy">{t(locale, "footer.privacy")}</Link>
              <Link href="/ethics">{t(locale, "footer.ethics")}</Link>
            </nav>
          </div>
          <p className="footer-parent">
            <a href={PARENT_URL} target="_blank" rel="noopener noreferrer">
              {t(locale, "site.parentFooter")}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
