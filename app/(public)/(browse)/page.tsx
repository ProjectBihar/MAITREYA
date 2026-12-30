import { Suspense } from "react";
import type { Metadata } from "next";
import {
  fetchLeadArticleRow,
  hydrateLeadArticle,
} from "../../../lib/home-lead";
import { fetchHomeStoryGrid } from "../../../lib/home-grid";
import { fetchEditorPicks } from "../../../lib/editor-picks";
import { getRequestLocale } from "../../../lib/i18n/server";
import { t } from "../../../lib/i18n";
import { BASE_URL, SITE_NAME } from "../../../lib/site";
import { SITE_CARD } from "../../../lib/seo";
import { serializeJsonLd } from "../../../lib/json-ld";
import NewsletterForm from "../../components/NewsletterForm";
import HomeLeadSlot from "../../components/HomeLeadSlot";
import HomeStorySection from "../../components/HomeStorySection";
import {
  HomeGridSkeleton,
  HomeLeadSkeleton,
} from "../../components/skeletons/HomePageSkeleton";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const locale = getRequestLocale();
  const title = `${SITE_NAME} ${t(locale, "site.titleSuffix")}`;
  const description = t(locale, "site.homeDescription");
  const ogDesc = t(locale, "site.tagline");

  return {
    title,
    description,
    openGraph: {
      title: SITE_NAME,
      description: ogDesc,
      url: BASE_URL,
      siteName: SITE_NAME,
      type: "website",
      images: [SITE_CARD],
    },
    twitter: {
      card: "summary_large_image",
      title: SITE_NAME,
      description: ogDesc,
      images: [SITE_CARD.url],
    },
    alternates: {
      canonical: BASE_URL,
    },
  };
}

export default async function Home() {
  const locale = getRequestLocale();
  const leadRowPromise = fetchLeadArticleRow();
  const editorPicksPromise = fetchEditorPicks(locale);
  const leadPromise = leadRowPromise.then((row) =>
    row ? hydrateLeadArticle(row, locale) : null
  );
  const gridPromise = leadRowPromise.then((row) =>
    fetchHomeStoryGrid(
      [row?.id].filter((id): id is string => Boolean(id)),
      locale
    )
  );

  return (
    <main id="main-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: SITE_NAME,
            url: BASE_URL,
            inLanguage: locale,
            description: t(locale, "site.tagline"),
          }),
        }}
      />

      <Suspense fallback={<HomeLeadSkeleton />}>
        <HomeLeadSlot leadPromise={leadPromise} locale={locale} />
      </Suspense>

      <Suspense fallback={<HomeGridSkeleton />}>
        <HomeStorySection
          gridPromise={gridPromise}
          leadRowPromise={leadRowPromise}
          editorPicksPromise={editorPicksPromise}
          locale={locale}
        />
      </Suspense>

      <section className="newsletter newsletter-quiet" id="letter">
        <p>{t(locale, "newsletter.kicker")}</p>

        <h2>{t(locale, "newsletter.heading")}</h2>

        <NewsletterForm />
      </section>
    </main>
  );
}
