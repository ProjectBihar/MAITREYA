import { Suspense } from "react";
import type { Metadata } from "next";
import {
  fetchLeadArticleRow,
  hydrateLeadArticle,
} from "../lib/home-lead";
import { BASE_URL, SITE_NAME } from "../lib/site";
import { serializeJsonLd } from "../lib/json-ld";
import Footer from "./components/Footer";
import PublicHeader from "./components/PublicHeader";
import NewsletterForm from "./components/NewsletterForm";
import HomeLeadSlot from "./components/HomeLeadSlot";
import HomeStorySection from "./components/HomeStorySection";
import { fetchHomeStoryGrid } from "../lib/home-grid";
import {
  HomeGridSkeleton,
  HomeLeadSkeleton,
} from "./components/skeletons/HomePageSkeleton";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "MAITREYA — Ideas, evidence, and stories for Bihar",
  description:
    "A serious, world-class home for long-form ideas about Bihar's future. Essays, reportage, and argument that treat the state's trajectory with intellectual seriousness.",
  openGraph: {
    title: "MAITREYA",
    description:
      "Ideas, evidence, and stories for Bihar's next chapter.",
    url: BASE_URL,
    siteName: "MAITREYA",
    type: "website",
  },
  alternates: {
    canonical: BASE_URL,
  },
};

export default async function Home() {
  const leadRowPromise = fetchLeadArticleRow();
  const leadPromise = leadRowPromise.then((row) =>
    row ? hydrateLeadArticle(row) : null
  );
  const gridPromise = leadRowPromise.then((row) =>
    fetchHomeStoryGrid(row?.id)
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
            description:
              "Ideas, evidence, and stories for Bihar's next chapter.",
          }),
        }}
      />

      <PublicHeader />

      <Suspense fallback={<HomeLeadSkeleton />}>
        <HomeLeadSlot leadPromise={leadPromise} />
      </Suspense>

      <Suspense fallback={<HomeGridSkeleton />}>
        <HomeStorySection
          gridPromise={gridPromise}
          leadRowPromise={leadRowPromise}
        />
      </Suspense>

      <section className="newsletter newsletter-quiet" id="letter">
        <p>THE LETTER</p>

        <h2>A thoughtful dispatch from Bihar.</h2>

        <NewsletterForm />
      </section>

      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </main>
  );
}
