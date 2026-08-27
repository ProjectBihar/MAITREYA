import { Suspense } from "react";
import type { Metadata } from "next";
import { BASE_URL } from "../../../lib/site";
import {
  getPublishedArticle,
  getPublishedArticleSlugs,
} from "../../../lib/public-article";
import Footer from "../../components/Footer";
import PublicHeader from "../../components/PublicHeader";
import ReadingProgress from "../../components/ReadingProgress";
import ViewCounter from "../../components/ViewCounter";
import {
  ArticleAfterwordSkeleton,
  ArticleBodySkeleton,
  ArticleIntroSkeleton,
} from "../../components/skeletons/ArticlePageSkeleton";
import ArticleIntro from "./ArticleIntro";
import ArticleBody from "./ArticleBody";
import ArticleAfterword from "./ArticleAfterword";

/*
 * ISR: article pages are cached and revalidated at most 60s after a
 * request (plus instant invalidation via /api/revalidate on publish).
 * View counting moved to /api/views (client beacon) so this page can be cached.
 */
export const revalidate = 60;

export async function generateStaticParams() {
  try {
    const slugs = await getPublishedArticleSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const article = await getPublishedArticle(params.slug);

  if (!article) {
    return { title: "Article Not Found \u2014 MAITREYA" };
  }

  const description =
    (article.meta_description?.trim() || article.subtitle) ??
    "Ideas, evidence, and stories for Bihar's next chapter.";

  const url = `${BASE_URL}/journal/${article.slug}`;
  const ogImage = `${url}/opengraph-image`;

  return {
    title: `${article.title} \u2014 MAITREYA`,
    description,
    openGraph: {
      title: article.title,
      description,
      url,
      siteName: "MAITREYA",
      type: "article",
      images: [{ url: ogImage, width: 1200, height: 630, alt: article.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description,
      images: [ogImage],
    },
    alternates: {
      canonical: url,
    },
  };
}

export default function ArticlePage({ params }: { params: { slug: string } }) {
  return (
    <main id="main-content">
      <ReadingProgress />
      <ViewCounter slug={params.slug} />
      <PublicHeader backHref="/" />

      <Suspense fallback={<ArticleIntroSkeleton />}>
        <ArticleIntro slug={params.slug} />
      </Suspense>

      <Suspense fallback={<ArticleBodySkeleton />}>
        <ArticleBody slug={params.slug} />
      </Suspense>

      <Suspense fallback={<ArticleAfterwordSkeleton />}>
        <ArticleAfterword slug={params.slug} />
      </Suspense>

      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </main>
  );
}
