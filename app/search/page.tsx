import Link from "next/link";
import type { Metadata } from "next";
import PublicHeader from "../components/PublicHeader";
import StoryGrid from "../components/StoryGrid";
import Footer from "../components/Footer";
import { createPublicClient } from "../../lib/supabase/public";
import { fetchStoryCards } from "../../lib/stories";
import { listingCanonical } from "../../lib/seo";

type SearchParams = { q?: string };

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const q = (searchParams.q ?? "").trim().slice(0, 80);

  return {
    title: q ? `Search: ${q} — MAITREYA` : "Search — MAITREYA",
    description: "Search published essays and standfirsts on MAITREYA.",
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
  const supabase = createPublicClient();
  const q = (searchParams.q ?? "").trim().slice(0, 80);

  const result = q
    ? await fetchStoryCards({ supabase, search: q, perPage: 24 })
    : null;

  return (
    <main id="main-content">
      <PublicHeader />

      <section className="publication-width pj-archive-head">
        <p className="kicker">SEARCH</p>

        <h1>{q ? `Results for “${q}”` : "Search the Journal"}</h1>

        <form action="/search" method="get" className="pj-search-form">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Titles and standfirsts…"
            aria-label="Search query"
            maxLength={80}
          />

          <button type="submit" className="btn-primary">
            Search
          </button>
        </form>

        {q && result && (
          <p className="pj-archive-count">
            {result.total} {result.total === 1 ? "match" : "matches"}
          </p>
        )}
      </section>

      <div className="publication-width">
        {q && (
          <StoryGrid
            stories={result?.stories ?? []}
            emptyMessage={`Nothing published matches “${q}”. Try a shorter word.`}
          />
        )}

        {!q && (
          <p className="pj-empty">
            Start with an author, an idea, or a place.{" "}
            <Link href="/journal">Or read the archive →</Link>
          </p>
        )}
      </div>

      <Footer />
    </main>
  );
}
