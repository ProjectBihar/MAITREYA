import Link from "next/link";
import PublicHeader from "../components/PublicHeader";
import StoryGrid from "../components/StoryGrid";
import Footer from "../components/Footer";
import { createPublicClient } from "../../lib/supabase/public";
import { fetchStoryCards, pagerFor } from "../../lib/stories";

export const metadata = {
  title: "Archive \u2014 MAITREYA",
  description: "Every published essay, reportage and argument, newest first.",
};

type SearchParams = { page?: string };

const PER_PAGE = 12;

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
    <main>
      <PublicHeader />

      <section className="publication-width pj-archive-head">
        <p className="kicker">ARCHIVE</p>

        <h1>Everything we have published.</h1>

        <p className="pj-archive-count">
          {total === 0
            ? "No pieces yet."
            : `${first}\u2013${last} of ${total} \u00b7 newest first`}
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
                \u2190 Newer
              </Link>
            ) : (
              <span />
            )}

            <span className="pj-pager-state">
              Page {page} of {totalPages}
            </span>

            {hasNext ? (
              <Link href={hrefFor(page + 1)} className="btn-secondary">
                Older \u2192
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </div>

      <Footer />
    </main>
  );
}
