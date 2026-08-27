import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PublicHeader from "../../components/PublicHeader";
import StoryGrid from "../../components/StoryGrid";
import Footer from "../../components/Footer";
import { createPublicClient } from "../../../lib/supabase/public";
import { fetchStoryCards, pagerFor } from "../../../lib/stories";
import { listingCanonical } from "../../../lib/seo";

type Params = { slug: string };
type SearchParams = { page?: string };

const PER_PAGE = 12;

export const revalidate = 60;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}): Promise<Metadata> {
  const supabase = createPublicClient();
  const page = Math.max(1, Number(searchParams.page) || 1);

  const { data: author } = await supabase
    .from("authors")
    .select("name, bio")
    .eq("slug", params.slug)
    .single();

  if (!author) {
    return { title: "Author Not Found — MAITREYA" };
  }

  const canonical = listingCanonical(`/authors/${params.slug}`, page);

  return {
    title: `${author.name} — MAITREYA`,
    description:
      author.bio ?? `Essays and reporting by ${author.name}.`,
    alternates: { canonical },
    openGraph: {
      title: `${author.name} — MAITREYA`,
      description:
        author.bio ?? `Essays and reporting by ${author.name}.`,
      url: canonical,
      siteName: "MAITREYA",
      type: "profile",
    },
  };
}

export default async function AuthorPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const supabase = createPublicClient();

  const page = Math.max(1, Number(searchParams.page) || 1);

  const { stories, total, author } = await fetchStoryCards({
    supabase,
    page,
    perPage: PER_PAGE,
    authorSlug: params.slug,
  });

  if (!author) {
    notFound();
  }

  const { totalPages, hasPrev, hasNext } = pagerFor(total, page, PER_PAGE);

  const first = total === 0 ? 0 : (page - 1) * PER_PAGE + 1;
  const last = Math.min(total, page * PER_PAGE);

  function hrefFor(target: number) {
    return `/authors/${params.slug}?page=${target}`;
  }

  return (
    <main id="main-content">
      <PublicHeader />

      <section className="publication-width pj-archive-head">
        <p className="kicker">AUTHOR</p>

        <h1>{author.name}</h1>

        {author.bio && (
          <p className="pj-author-bio">{author.bio}</p>
        )}

        <p className="pj-archive-count">
          {total === 0
            ? "No pieces yet."
            : `${first}–${last} of ${total}`}
        </p>
      </section>

      <div className="publication-width">
        <StoryGrid
          stories={stories}
          emptyMessage={`Nothing published by ${author.name} yet.`}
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

      <Footer />
    </main>
  );
}
