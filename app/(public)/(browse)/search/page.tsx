import Link from "next/link";
import type { Metadata } from "next";
import StoryGrid from "../../../components/StoryGrid";
import { createPublicClient } from "../../../../lib/supabase/public";
import { fetchStoryCards } from "../../../../lib/stories";
import { listingCanonical } from "../../../../lib/seo";
import { getRequestLocale } from "../../../../lib/i18n/server";
import { t } from "../../../../lib/i18n";

type SearchParams = { q?: string };

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const locale = getRequestLocale();
  const q = (searchParams.q ?? "").trim().slice(0, 80);

  return {
    title: q
      ? `${t(locale, "search.titleWithQuery", { query: q })} ${t(locale, "site.titleSuffix")}`
      : `${t(locale, "search.title")} ${t(locale, "site.titleSuffix")}`,
    description: t(locale, "search.description"),
    robots: {
      index: false,
      follow: true,
    },
    alternates: {
      canonical: listingCanonical("/search", 1),
    },
  };
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const locale = getRequestLocale();
  const supabase = createPublicClient();
  const q = (searchParams.q ?? "").trim().slice(0, 80);

  const result = q
    ? await fetchStoryCards({ supabase, search: q, perPage: 24, locale })
    : null;

  return (
    <main id="main-content">
      <section className="publication-width pj-archive-head">
        <p className="kicker">{t(locale, "search.kicker")}</p>

        <h1>
          {q
            ? t(locale, "search.headingWithQuery", { query: q })
            : t(locale, "search.heading")}
        </h1>

        <form action="/search" method="get" className="pj-search-form">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder={t(locale, "search.placeholder")}
            aria-label={t(locale, "search.queryAria")}
            maxLength={80}
          />

          <button type="submit" className="btn-primary">
            {t(locale, "search.button")}
          </button>
        </form>

        {q && result && (
          <p className="pj-archive-count">
            {result.total === 1
              ? t(locale, "search.matchSingular", { total: result.total })
              : t(locale, "search.matchPlural", { total: result.total })}
          </p>
        )}
      </section>

      <div className="publication-width">
        {q && (
          <StoryGrid
            stories={result?.stories ?? []}
            emptyMessage={t(locale, "search.emptyMessage", { query: q })}
            locale={locale}
          />
        )}

        {!q && (
          <p className="pj-empty">
            {t(locale, "search.prompt")}{" "}
            <Link href="/journal">{t(locale, "search.promptArchiveLink")}</Link>
          </p>
        )}
      </div>
    </main>
  );
}
