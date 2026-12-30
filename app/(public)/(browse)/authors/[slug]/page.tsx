import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoryGrid from "../../../../components/StoryGrid";
import { createPublicClient } from "../../../../../lib/supabase/public";
import {
  localizedAuthorBio,
  resolveAuthorByPublicSlug,
} from "../../../../../lib/authors";
import { fetchStoryCards, pagerFor } from "../../../../../lib/stories";
import { cardTitle, listingCanonical, SITE_CARD } from "../../../../../lib/seo";
import { BASE_URL } from "../../../../../lib/site";
import { serializeJsonLd } from "../../../../../lib/json-ld";
import { authorPublicPath } from "../../../../../lib/author-url";
import { getRequestLocale } from "../../../../../lib/i18n/server";
import { t } from "../../../../../lib/i18n";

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
  const locale = getRequestLocale();
  const supabase = createPublicClient();
  const page = Math.max(1, Number(searchParams.page) || 1);

  const author = await resolveAuthorByPublicSlug(supabase, params.slug);

  if (!author) {
    return {
      title: `${t(locale, "author.notFoundTitle")} ${t(locale, "site.titleSuffix")}`,
      robots: { index: false, follow: false },
    };
  }

  const bio = localizedAuthorBio(author, locale);
  const description = bio ?? t(locale, "author.description", { name: author.name });
  const canonical = listingCanonical(`/authors/${params.slug}`, page);

  return {
    title: `${author.name} ${t(locale, "site.titleSuffix")}`,
    description,
    alternates: { canonical },
    openGraph: {
      title: cardTitle(author.name),
      description,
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
  const locale = getRequestLocale();
  const supabase = createPublicClient();

  const page = Math.max(1, Number(searchParams.page) || 1);

  const { stories, total, author } = await fetchStoryCards({
    supabase,
    page,
    perPage: PER_PAGE,
    authorSlug: params.slug,
    locale,
  });

  if (!author) {
    notFound();
  }

  const fullBio = localizedAuthorBio(
    { ...author, short_bio: author.short_bio ?? null, slug: params.slug },
    locale
  );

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
            description: fullBio ?? undefined,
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
          <p className="kicker">{t(locale, "author.kicker")}</p>

          <h1>{author.name}</h1>

          {fullBio && (
            <p className="pj-author-bio">{fullBio}</p>
          )}

          <p className="pj-archive-count">
            {total === 0
              ? t(locale, "author.emptyCount")
              : t(locale, "author.rangeCount", { first, last, total })}
          </p>
        </div>
      </section>

      <div className="publication-width">
        <StoryGrid
          stories={stories}
          emptyMessage={t(locale, "author.emptyMessage", { name: author.name })}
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
