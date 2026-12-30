import Link from "next/link";
import type { Metadata } from "next";
import StoryGrid from "../../../components/StoryGrid";
import { createPublicClient } from "../../../../lib/supabase/public";
import { fetchStoryCards, pagerFor } from "../../../../lib/stories";
import { cardTitle, listingCanonical, SITE_CARD } from "../../../../lib/seo";
import { getRequestLocale } from "../../../../lib/i18n/server";
import { t } from "../../../../lib/i18n";

type SearchParams = { page?: string };

const PER_PAGE = 12;

export const revalidate = 60;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const locale = getRequestLocale();
  const page = Math.max(1, Number(searchParams.page) || 1);
  const title = t(locale, "archive.title");
  const description = t(locale, "archive.description");

  return {
    title: `${title} ${t(locale, "site.titleSuffix")}`,
    description,
    alternates: {
      canonical: listingCanonical("/journal", page),
    },
    openGraph: {
      title: cardTitle(title),
      description,
      url: listingCanonical("/journal", page),
      siteName: "MAITREYA",
      type: "website",
      images: [SITE_CARD],
    },
    twitter: {
      card: "summary_large_image",
      title: cardTitle(title),
      images: [SITE_CARD.url],
    },
  };
}

function hrefFor(page: number) {
  return `/journal?page=${page}`;
}

export default async function JournalArchive({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const locale = getRequestLocale();
  const supabase = createPublicClient();

  const page = Math.max(1, Number(searchParams.page) || 1);

  const { stories, total } = await fetchStoryCards({
    supabase,
    page,
    perPage: PER_PAGE,
    locale,
  });

  const { totalPages, hasPrev, hasNext } = pagerFor(total, page, PER_PAGE);

  const first = total === 0 ? 0 : (page - 1) * PER_PAGE + 1;
  const last = Math.min(total, page * PER_PAGE);

  return (
    <main id="main-content">
      <section className="publication-width pj-archive-head">
        <p className="kicker">{t(locale, "archive.kicker")}</p>

        <h1>{t(locale, "archive.heading")}</h1>

        <p className="pj-archive-count">
          {total === 0
            ? t(locale, "archive.emptyCount")
            : t(locale, "archive.rangeCount", { first, last, total })}
        </p>
      </section>

      <div className="publication-width">
        <StoryGrid
          stories={stories}
          emptyMessage={t(locale, "archive.emptyMessage")}
          locale={locale}
        />

        {totalPages > 1 && (
          <nav className="pj-pager" aria-label={t(locale, "pager.aria")}>
            {hasPrev ? (
              <Link href={hrefFor(page - 1)} className="btn-secondary">
                {t(locale, "pager.newer")}
              </Link>
            ) : (
              <span />
            )}

            <span className="pj-pager-state">
              {t(locale, "pager.state", { page, totalPages })}
            </span>

            {hasNext ? (
              <Link href={hrefFor(page + 1)} className="btn-secondary">
                {t(locale, "pager.older")}
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </div>
    </main>
  );
}
