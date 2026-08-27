import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PublicHeader from "../../../components/PublicHeader";
import StoryGrid from "../../../components/StoryGrid";
import Footer from "../../../components/Footer";
import { createPublicClient } from "../../../../lib/supabase/public";
import { fetchStoryCards, pagerFor } from "../../../../lib/stories";
import { listingCanonical } from "../../../../lib/seo";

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

  const { data: category } = await supabase
    .from("categories")
    .select("name")
    .eq("slug", params.slug)
    .single();

  if (!category) {
    return { title: "Section Not Found — MAITREYA" };
  }

  const canonical = listingCanonical(
    `/journal/category/${params.slug}`,
    page
  );

  return {
    title: `${category.name} — MAITREYA`,
    description: `Essays and reporting in the ${category.name} section.`,
    alternates: { canonical },
    openGraph: {
      title: `${category.name} — MAITREYA`,
      url: canonical,
      siteName: "MAITREYA",
      type: "website",
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const supabase = createPublicClient();

  const page = Math.max(1, Number(searchParams.page) || 1);

  const { stories, total, category } = await fetchStoryCards({
    supabase,
    page,
    perPage: PER_PAGE,
    categorySlug: params.slug,
  });

  if (!category) {
    notFound();
  }

  const { totalPages, hasPrev, hasNext } = pagerFor(total, page, PER_PAGE);

  const first = total === 0 ? 0 : (page - 1) * PER_PAGE + 1;
  const last = Math.min(total, page * PER_PAGE);

  function hrefFor(target: number) {
    return `/journal/category/${params.slug}?page=${target}`;
  }

  return (
    <main id="main-content">
      <PublicHeader />

      <section className="publication-width pj-archive-head">
        <p className="kicker">SECTION</p>

        <h1>{category.name}</h1>

        <p className="pj-archive-count">
          {total === 0
            ? "No pieces in this section yet."
            : `${first}–${last} of ${total}`}
        </p>
      </section>

      <div className="publication-width">
        <StoryGrid
          stories={stories}
          emptyMessage={`Nothing has been published in ${category.name} yet.`}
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
