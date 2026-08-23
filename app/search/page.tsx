import Link from "next/link";
import PublicHeader from "../components/PublicHeader";
import StoryGrid from "../components/StoryGrid";
import Footer from "../components/Footer";
import { createClient } from "../../lib/supabase/server";
import { fetchStoryCards } from "../../lib/stories";

export const metadata = {
  title: "Search — Project Bihar Journal",
};

type SearchParams = { q?: string };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const supabase = createClient();
  const q = (searchParams.q ?? "").trim().slice(0, 80);

  const result = q
    ? await fetchStoryCards({ supabase, search: q, perPage: 24 })
    : null;

  return (
    <main>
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
