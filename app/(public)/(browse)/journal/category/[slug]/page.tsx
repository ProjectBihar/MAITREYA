import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoryGrid from "../../../../../components/StoryGrid";
import { createPublicClient } from "../../../../../../lib/supabase/public";
import { isMissingColumn } from "../../../../../../lib/supabase/missing-column";
import { fetchStoryCards, pagerFor } from "../../../../../../lib/stories";
import { cardTitle, listingCanonical, SITE_CARD } from "../../../../../../lib/seo";
import { getRequestLocale } from "../../../../../../lib/i18n/server";
import { pickLocalizedField, t } from "../../../../../../lib/i18n";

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

  const first = await supabase
    .from("categories")
    .select("name, name_mai, name_bho, name_mag")
    .eq("slug", params.slug)
    .single();

  let catRow: Record<string, unknown> | null = null;
  if (isMissingColumn(first.error)) {
    const retry = await supabase
      .from("categories")
      .select("name")
      .eq("slug", params.slug)
      .single();
    catRow = (retry.data as unknown as Record<string, unknown> | null) ?? null;
  } else {
    catRow = (first.data as unknown as Record<string, unknown> | null) ?? null;
  }

  if (!catRow) {
    return {
      title: `${t(locale, "section.notFoundTitle")} ${t(locale, "site.titleSuffix")}`,
      robots: { index: false, follow: false },
    };
  }

  const name = pickLocalizedField(catRow, "name", locale) ?? String(catRow.name);
  const description = t(locale, "section.description", { name });
  const canonical = listingCanonical(`/journal/category/${params.slug}`, page);

  return {
    title: `${name} ${t(locale, "site.titleSuffix")}`,
    description,
    alternates: { canonical },
    openGraph: {
      title: cardTitle(name),
      description,
      url: canonical,
      siteName: "MAITREYA",
      type: "website",
      images: [SITE_CARD],
    },
    twitter: {
      card: "summary_large_image",
      title: cardTitle(name),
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
  const locale = getRequestLocale();
  const supabase = createPublicClient();

  const page = Math.max(1, Number(searchParams.page) || 1);

  const { stories, total, category } = await fetchStoryCards({
    supabase,
    page,
    perPage: PER_PAGE,
    categorySlug: params.slug,
    locale,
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
        <p className="kicker">{t(locale, "section.kicker")}</p>

        <h1>{category.name}</h1>

        <p className="pj-archive-count">
          {total === 0
            ? t(locale, "section.emptyCount")
            : t(locale, "section.rangeCount", { first, last, total })}
        </p>
      </section>

      <div className="publication-width">
        <StoryGrid
          stories={stories}
          emptyMessage={t(locale, "section.emptyMessage", { name: category.name })}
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
