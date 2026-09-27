import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoryGrid from "../../../../../components/StoryGrid";
import { createPublicClient } from "../../../../../../lib/supabase/public";
import { fetchStoryCards, pagerFor } from "../../../../../../lib/stories";
import { cardTitle, listingCanonical, SITE_CARD } from "../../../../../../lib/seo";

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
    /*
     * This route reads searchParams, so it renders dynamically and the response
     * streams: notFound() below still paints the 404 page but the status is
     * already committed as 200. noindex is what actually keeps these out of the
     * index.
     */
    return {
      title: "Section Not Found \u2014 MAITREYA",
      robots: { index: false, follow: false },
    };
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
      title: cardTitle(category.name),
      description: `Essays and reporting in the ${category.name} section.`,
      url: canonical,
      siteName: "MAITREYA",
      type: "website",
      images: [SITE_CARD],
    },
    twitter: {
      card: "summary_large_image",
      title: cardTitle(category.name),
      images: [SITE_CARD.url],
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
    </main>
  );
}
