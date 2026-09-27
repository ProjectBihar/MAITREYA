import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BASE_URL } from "../../../../lib/site";
import { cardTitle } from "../../../../lib/seo";
import {
  getPublishedArticle,
  getPublishedArticleSlugs,
} from "../../../../lib/public-article";
import {
  ArticleAfterwordSkeleton,
  ArticleBodySkeleton,
  ArticleIntroSkeleton,
} from "../../../components/skeletons/ArticlePageSkeleton";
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
    // Not indexed, and no stray homepage card leaking through the root layout.
    return {
      title: "Article Not Found \u2014 MAITREYA",
      robots: { index: false, follow: false },
    };
  }

  const description =
    (article.meta_description?.trim() || article.subtitle) ??
    "Ideas, evidence, and stories for Bihar's next chapter.";

  const url = `${BASE_URL}/journal/${article.slug}`;
  const card = cardTitle(article.title);
  const ogImage = `${BASE_URL}/api/og/${article.slug}`;

  return {
    title: `${article.title} \u2014 MAITREYA`,
    description,
    openGraph: {
      title: card,
      description,
      url,
      siteName: "MAITREYA",
      type: "article",
      images: [{ url: ogImage, width: 1200, height: 630, alt: article.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: card,
      description,
      images: [ogImage],
    },
    alternates: {
      canonical: url,
    },
  };
}

export default async function ArticlePage({ params }: { params: { slug: string } }) {
  /*
   * Existence is checked here, NOT inside the Suspense boundaries below.
   * notFound() thrown from a suspended boundary resolves after the shell has
   * already flushed, so the response ships as HTTP 200 and search engines index
   * an "Article Not Found" page. Checking up front makes it a real 404.
   * getPublishedArticle is React-cached, so this costs no extra query.
   */
  if (!(await getPublishedArticle(params.slug))) {
    notFound();
  }

  return (
    <>
      <Suspense fallback={<ArticleIntroSkeleton />}>
        <ArticleIntro slug={params.slug} />
      </Suspense>

      <Suspense fallback={<ArticleBodySkeleton />}>
        <ArticleBody slug={params.slug} />
      </Suspense>

      <Suspense fallback={<ArticleAfterwordSkeleton />}>
        <ArticleAfterword slug={params.slug} />
      </Suspense>
    </>
  );
}
