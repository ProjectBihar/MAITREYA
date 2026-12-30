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
import { getRequestLocale } from "../../../../lib/i18n/server";
import { appendLangParam, t } from "../../../../lib/i18n";
import {
  ArticleAfterwordSkeleton,
  ArticleBodySkeleton,
  ArticleIntroSkeleton,
} from "../../../components/skeletons/ArticlePageSkeleton";
import ArticleIntro from "./ArticleIntro";
import ArticleBody from "./ArticleBody";
import ArticleAfterword from "./ArticleAfterword";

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
  const locale = getRequestLocale();
  const article = await getPublishedArticle(params.slug, locale);

  if (!article) {
    return {
      title: `${t(locale, "article.notFoundTitle")} ${t(locale, "site.titleSuffix")}`,
      robots: { index: false, follow: false },
    };
  }

  const effectiveLocale = article.translationLocale ?? locale;
  const description =
    (article.meta_description?.trim() || article.subtitle) ??
    t(locale, "site.tagline");

  const socialTitle = resolveOgTitle(article.og_title, article.title);
  const socialDescription = trimOrNull(article.og_description) ?? description;

  const canonicalUrl = `${BASE_URL}/journal/${article.slug}`;
  const shareUrl =
    effectiveLocale === "en"
      ? canonicalUrl
      : appendLangParam(canonicalUrl, effectiveLocale);
  const card = cardTitle(socialTitle);
  const ogImage = ogCardUrl(
    article.slug,
    article.og_updated_at,
    effectiveLocale
  );

  return {
    title: `${article.title} ${t(locale, "site.titleSuffix")}`,
    description,
    openGraph: {
      title: card,
      description: socialDescription,
      url: shareUrl,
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
      canonical: canonicalUrl,
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: { slug: string };
}) {
  const locale = getRequestLocale();

  if (!(await getPublishedArticle(params.slug, locale))) {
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
