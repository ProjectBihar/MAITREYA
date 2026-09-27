import Link from "next/link";
import type { Metadata } from "next";
import StoryGrid from "../../../components/StoryGrid";
import { createPublicClient } from "../../../../lib/supabase/public";
import { fetchStoryCards, pagerFor } from "../../../../lib/stories";
import { cardTitle, listingCanonical, SITE_CARD } from "../../../../lib/seo";

type SearchParams = { page?: string };

const PER_PAGE = 12;

export const revalidate = 60;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const page = Math.max(1, Number(searchParams.page) || 1);

  return {
    title: "Archive — MAITREYA",
    description:
      "Every published essay, reportage and argument from MAITREYA, newest first.",
    alternates: {
      canonical: listingCanonical("/journal", page),
    },
    openGraph: {
      title: cardTitle("Archive"),
      description:
        "Every published essay, reportage and argument from MAITREYA, newest first.",
      url: listingCanonical("/journal", page),
      siteName: "MAITREYA",
      type: "website",
      images: [SITE_CARD],
    },
    twitter: {
      card: "summary_large_image",
      title: cardTitle("Archive"),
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
  const supabase = createPublicClient();

  const page = Math.max(1, Number(searchParams.page) || 1);

  const { stories, total } = await fetchStoryCards({
    supabase,
    page,
    perPage: PER_PAGE,
  });

  const { totalPages, hasPrev, hasNext } = pagerFor(total, page, PER_PAGE);

  const first = total === 0 ? 0 : (page - 1) * PER_PAGE + 1;
  const last = Math.min(total, page * PER_PAGE);

  return (
    <main id="main-content">
      <section className="publication-width pj-archive-head">
        <p className="kicker">ARCHIVE</p>

        <h1>Everything we have published.</h1>

        <p className="pj-archive-count">
          {total === 0
            ? "No pieces yet."
            : `${first}–${last} of ${total} · newest first`}
        </p>
      </section>

      <div className="publication-width">
        <StoryGrid
          stories={stories}
          emptyMessage="Nothing has been published yet."
        />

        {totalPages > 1 && (
          <nav className="pj-pager" aria-label="Pagination">
            {hasPrev ? (
              <Link href={hrefFor(page - 1)} className="btn-secondary">
                ← Newer
              </Link>
            ) : (
              <span />
            )}

            <span className="pj-pager-state">
              Page {page} of {totalPages}
            </span>

            {hasNext ? (
              <Link href={hrefFor(page + 1)} className="btn-secondary">
                Older →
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
