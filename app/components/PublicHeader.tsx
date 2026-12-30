import { Suspense } from "react";
import Link from "next/link";
import { getPublicSections } from "../../lib/taxonomy";
import { getRequestLocale } from "../../lib/i18n/server";
import { t } from "../../lib/i18n";
import PublicMenu from "./PublicMenu";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageSwitcher } from "./LanguageSwitcher";

const PARENT_URL = "https://projectbihar.org/";

export default async function PublicHeader({
  backHref,
}: {
  backHref?: string;
}) {
  const locale = getRequestLocale();
  const sections = backHref ? [] : await getPublicSections(locale);

  return (
    <header className="publication-header">
      {backHref ? (
        <Link
          href={backHref}
          className="menu-button"
          aria-label={t(locale, "header.backAria")}
        >
          ←
        </Link>
      ) : (
        <PublicMenu sections={sections} />
      )}

      <Link
        href="/"
        className="publication-logo"
        aria-label={t(locale, "header.homeAria")}
      >
        MAITREYA
      </Link>

      <div className="publication-actions">
        <Suspense fallback={null}>
          <LanguageSwitcher />
        </Suspense>

        <ThemeToggle />

        <span className="header-divider" aria-hidden="true" />

        <a
          className="parent-badge"
          href={PARENT_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span className="parent-line">
            <span className="parent-a">{t(locale, "site.parentLinePrefix")}</span>
            PrōjectBihar
          </span>
          <span className="parent-sub">{t(locale, "site.parentSub")}</span>
        </a>
      </div>
    </header>
  );
}
