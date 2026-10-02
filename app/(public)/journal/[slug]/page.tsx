import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BASE_URL } from "../../../../lib/site";
import { cardTitle } from "../../../../lib/seo";
import {
  ogCardUrl,
  resolveOgTitle,
  trimOrNull,
} from "../../../../lib/social-card";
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

  /*
   * Social headline/standfirst fall back to exactly what the card has always
   * shown, so an untouched article keeps its current metadata. Only the
   * share *title* follows the override — <title> and the SERP description are
   * editorial, not social, and stay on the article's own words.
   */
  const socialTitle = resolveOgTitle(article.og_title, article.title);
  const socialDescription = trimOrNull(article.og_description) ?? description;

  const url = `${BASE_URL}/journal/${article.slug}`;
  const card = cardTitle(socialTitle);

  /*
   * Versioned, so a changed card is a changed URL.
   *
   * Scrapers keep an OG image for the life of its URL; stamping the URL with
   * og_updated_at (bumped by trigger whenever the card's inputs change) gives
   * them a reason to refetch without ever producing a fresh URL on its own —
   * the value is stable until something that affects the card actually moves.
   * Both Open Graph and Twitter get the same string, so the two never
   * disagree about which card is current.
   */
  const ogImage = ogCardUrl(article.slug, article.og_updated_at);

  return {
    title: `${article.title} \u2014 MAITREYA`,
    description,
    openGraph: {
      title: card,
      description: socialDescription,
      url,
      siteName: "MAITREYA",
      type: "article",
      images: [
        { url: ogImage, width: 1200, height: 630, alt: socialTitle },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: card,
      description: socialDescription,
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
