import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoryGrid from "../../../../components/StoryGrid";
import { createPublicClient } from "../../../../../lib/supabase/public";
import { resolveAuthorByPublicSlug } from "../../../../../lib/authors";
import { fetchStoryCards, pagerFor } from "../../../../../lib/stories";
import { cardTitle, listingCanonical, SITE_CARD } from "../../../../../lib/seo";
import { BASE_URL } from "../../../../../lib/site";
import { serializeJsonLd } from "../../../../../lib/json-ld";
import { authorPublicPath } from "../../../../../lib/author-url";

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

  const author = await resolveAuthorByPublicSlug(supabase, params.slug);

  if (!author) {
    /* See the note in journal/category/[slug]/page.tsx: dynamic render, so the
     * status is committed as 200 before notFound() can set a 404. */
    return {
      title: "Author Not Found \u2014 MAITREYA",
      robots: { index: false, follow: false },
    };
  }

  const canonical = listingCanonical(`/authors/${params.slug}`, page);

  return {
    title: `${author.name} — MAITREYA`,
    description:
      author.bio ?? `Essays and reporting by ${author.name}.`,
    alternates: { canonical },
    openGraph: {
      title: cardTitle(author.name),
      description:
        author.bio ?? `Essays and reporting by ${author.name}.`,
      url: canonical,
      siteName: "MAITREYA",
      type: "profile",
      images: [SITE_CARD],
    },
    twitter: {
      card: "summary_large_image",
      title: cardTitle(author.name),
      images: [SITE_CARD.url],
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "Person",
            name: author.name,
            description: author.bio ?? undefined,
            url: `${BASE_URL}${authorPublicPath(author)}`,
            image: author.avatar_url ?? undefined,
          }),
        }}
      />

      <section className="publication-width pj-archive-head pj-author-head">
        {author.avatar_url && (
          <Image
            className="pj-author-avatar"
            src={author.avatar_url}
            alt=""
            width={84}
            height={84}
          />
        )}

        <div>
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
        </div>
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
    </main>
  );
}
