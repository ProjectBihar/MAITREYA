import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { createPublicClient } from "../lib/supabase/public";
import type { Author, Category, Media, ArticleWithData } from "../lib/types";
import { authorPublicSlug } from "../lib/author-url";
import { BASE_URL, SITE_NAME } from "../lib/site";
import { serializeJsonLd } from "../lib/json-ld";
import { selectMostRead } from "../lib/most-read";
import Footer from "./components/Footer";
import PublicHeader from "./components/PublicHeader";
import NewsletterForm from "./components/NewsletterForm";

/*
 * ISR: the homepage is statically cached and revalidated at most
 * 60s after a request (plus instant invalidation via /api/revalidate
 * on every admin publish/save/delete).
 */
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

function makePublicUrl(
  supabase: ReturnType<typeof createPublicClient>,
  storagePath: string | null
) {
  if (!storagePath) {
    return null;
  }

  const { data } = supabase.storage
    .from("article-images")
    .getPublicUrl(storagePath);

  return data.publicUrl;
}

export default async function Home() {
  const supabase = createPublicClient();

  /*
   * =====================================================
   * PUBLISHED ARTICLES — bounded, ordered in SQL
   * =====================================================
   *
   * Phase 5 (TD-07): editorial ordering now happens in PostgREST
   * (featured DESC → editorial_order ASC → published_at DESC) and
   * the query is hard-bounded to 50 rows. Index 0 of the result is
   * the editorial lead by construction.
   */

  const articleSelectWithViews = `
        id,
        title,
        subtitle,
        slug,
        status,
        published_at,
        author_id,
        category_id,
        cover_image_id,
        featured,
        editorial_order,
        view_count
      `;

  const articleSelectFallback = `
        id,
        title,
        subtitle,
        slug,
        status,
        published_at,
        author_id,
        category_id,
        cover_image_id,
        featured,
        editorial_order
      `;

  const fullQuery = await supabase
    .from("articles")
    .select(articleSelectWithViews)
    .eq("status", "published")
    .order("featured", { ascending: false })
    .order("editorial_order", { ascending: true })
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(50);

  const articlesResult =
    fullQuery.error
      ? await supabase
          .from("articles")
          .select(articleSelectFallback)
          .eq("status", "published")
          .order("featured", { ascending: false })
          .order("editorial_order", { ascending: true })
          .order("published_at", { ascending: false, nullsFirst: false })
          .limit(50)
      : fullQuery;

  const {
    data: articles,
    error: articlesError,
  } = articlesResult;

  if (articlesError) {
    console.error(
      "Failed to load articles:",
      articlesError
    );

    return (
      <main id="main-content">
        <PublicHeader />

        <section className="publication-width">
          <div
            style={{
              padding: "120px 0",
              textAlign: "center",
            }}
          >
            <p className="kicker">
              MAITREYA
            </p>

            <h1>
              Unable to load the Journal.
            </h1>

            <p>
              Please try again shortly.
            </p>
          </div>
        </section>
      </main>
    );
  }

  const publishedArticles =
    (articles ?? []) as NonNullable<typeof articles>;

  const leadId = publishedArticles[0]?.id ?? null;

  const mostReadSelect = articleSelectWithViews;
  const mostReadFallbackSelect = articleSelectFallback;

  let mostReadRows: typeof publishedArticles = [];

  if (leadId) {
    const ranked = await supabase
      .from("articles")
      .select(mostReadSelect)
      .eq("status", "published")
      .neq("id", leadId)
      .order("view_count", { ascending: false, nullsFirst: false })
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(3);

    if (ranked.error) {
      const recency = await supabase
        .from("articles")
        .select(mostReadFallbackSelect)
        .eq("status", "published")
        .neq("id", leadId)
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(3);

      mostReadRows = (recency.data ?? []) as typeof publishedArticles;
    } else {
      mostReadRows = (ranked.data ?? []) as typeof publishedArticles;
    }
  }

  if (mostReadRows.length === 0 && publishedArticles.length > 1) {
    mostReadRows = selectMostRead(publishedArticles, {
      excludeId: leadId,
      limit: 3,
    });
  }

  /*
   * =====================================================
   * RELATED DATA — bulk hydration
   * =====================================================
   */

  const articlesForMaps = [
    ...publishedArticles,
    ...mostReadRows.filter(
      (row) => !publishedArticles.some((article) => article.id === row.id)
    ),
  ];

  const authorIds = Array.from(
    new Set(
      articlesForMaps
        .map((article) => article.author_id)
        .filter(
          (id): id is string => Boolean(id)
        )
    )
  );

  const categoryIds = Array.from(
    new Set(
      articlesForMaps
        .map((article) => article.category_id)
        .filter(
          (id): id is string => Boolean(id)
        )
    )
  );

  const mediaIds = Array.from(
    new Set(
      articlesForMaps
        .map((article) => article.cover_image_id)
        .filter(
          (id): id is string => Boolean(id)
        )
    )
  );

  const [
    { data: authors },
    { data: categories },
    { data: media },
  ] = await Promise.all([
    authorIds.length > 0
      ? supabase
          .from("authors")
          .select("id, name, slug")
          .in("id", authorIds)
      : Promise.resolve({
          data: [] as Author[],
        }),

    categoryIds.length > 0
      ? supabase
          .from("categories")
          .select("id, name, slug")
          .in("id", categoryIds)
      : Promise.resolve({
          data: [] as Category[],
        }),

    mediaIds.length > 0
      ? supabase
          .from("media")
          .select(
            `
              id,
              filename,
              storage_path,
              alt_text,
              caption,
              credit
            `
          )
          .in("id", mediaIds)
      : Promise.resolve({
          data: [] as Media[],
        }),
  ]);

  /*
   * =====================================================
   * LOOKUP MAPS
   * =====================================================
   */

  const authorMap = new Map(
    ((authors ?? []) as Author[]).map(
      (author) => [author.id, author]
    )
  );

  const categoryMap = new Map(
    ((categories ?? []) as Category[]).map(
      (category) => [category.id, category]
    )
  );

  const mediaMap = new Map(
    ((media ?? []) as Media[]).map(
      (item) => [item.id, item]
    )
  );

  /*
   * =====================================================
   * BUILD PUBLIC ARTICLE DATA
   * =====================================================
   */

  const articlesWithData: ArticleWithData[] =
    articlesForMaps.map((article) => {
      const author = article.author_id
        ? authorMap.get(article.author_id)
        : undefined;

      const category = article.category_id
        ? categoryMap.get(article.category_id)
        : undefined;

      const coverImage = article.cover_image_id
        ? mediaMap.get(article.cover_image_id)
        : undefined;

      return {
        ...article,

        authorName:
          author?.name ?? "MAITREYA",

        authorSlug: author
          ? authorPublicSlug({ slug: author.slug, name: author.name })
          : "maitreya",

        categoryName:
          category?.name ?? "Bihar’s Future",

        coverImageUrl: makePublicUrl(
          supabase,
          coverImage?.storage_path ?? null
        ),

        coverImageAlt:
          coverImage?.alt_text ??
          article.title,
      };
    });

  /*
   * =====================================================
   * LEAD + REMAINING ARTICLES
   * =====================================================
   */

  const articleById = new Map(
    articlesWithData.map((article) => [article.id, article])
  );

  const leadArticle =
    (publishedArticles[0]
      ? articleById.get(publishedArticles[0].id)
      : undefined) ?? null;

  const remainingArticles = publishedArticles
    .slice(1, 10)
    .map((article) => articleById.get(article.id))
    .filter((article): article is ArticleWithData => Boolean(article));

  const mostReadArticles = mostReadRows
    .map((row) => articleById.get(row.id))
    .filter((article): article is ArticleWithData => Boolean(article))
    .filter((article) => article.id !== leadArticle?.id)
    .slice(0, 3);

  /*
   * =====================================================
   * PAGE
   * =====================================================
   */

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

      {/* =====================================================
          HEADER
          ===================================================== */}

      <PublicHeader />

      {/* =====================================================
          LEAD STORY
          ===================================================== */}

      {leadArticle && (
        <section className="lead-story publication-width">
          <article className="lead-copy">
            <p className="kicker">
              FEATURE ·{" "}
              {leadArticle.categoryName.toUpperCase()}
            </p>

            <h1>
              <Link
                href={`/journal/${leadArticle.slug}`}
              >
                {leadArticle.title}
              </Link>
            </h1>

            <p className="lead-byline">
              BY{" "}
              <Link href={`/authors/${leadArticle.authorSlug}`}>
                {leadArticle.authorName.toUpperCase()}
              </Link>
            </p>

            <p className="lead-summary">
              {leadArticle.subtitle ??
                "Ideas, evidence, and stories for Bihar’s next chapter."}
            </p>
          </article>

          <Link
            className="lead-art"
            href={`/journal/${leadArticle.slug}`}
            aria-label={`Read ${leadArticle.title}`}
          >
            {leadArticle.coverImageUrl && (
              <Image
                src={leadArticle.coverImageUrl}
                alt={leadArticle.coverImageAlt}
                fill
                priority
                sizes="(max-width: 900px) 100vw, 720px"
                style={{ objectFit: "cover" }}
              />
            )}

            {!leadArticle.coverImageUrl && (
              <span>
                MAITREYA
              </span>
            )}
          </Link>
        </section>
      )}

      {/* =====================================================
          STORIES
          ===================================================== */}

      {remainingArticles.length > 0 && (
        <section className="story-grid publication-width">
          {remainingArticles.map((article) => (
            <article
              className="story"
              key={article.id}
            >
              <Link
                href={`/journal/${article.slug}`}
                className="story-art"
                aria-label={`Read ${article.title}`}
              >
                {article.coverImageUrl && (
                  <Image
                    src={article.coverImageUrl}
                    alt={article.coverImageAlt}
                    fill
                    sizes="(max-width: 700px) 100vw, (max-width: 1100px) 33vw, 380px"
                    style={{ objectFit: "cover" }}
                  />
                )}
              </Link>

              <div className="story-meta">
                <span>
                  {article.categoryName.toUpperCase()}
                </span>
              </div>

              <h2>
                <Link
                  href={`/journal/${article.slug}`}
                >
                  {article.title}
                </Link>
              </h2>

              <p className="story-author">
                <Link href={`/authors/${article.authorSlug}`}>
                  {article.authorName}
                </Link>
              </p>
            </article>
          ))}
        </section>
      )}

      {mostReadArticles.length > 0 && (
        <section className="collection">
          <div className="publication-width">
            <p className="collection-label">
              MOST READ
            </p>

            <div className="story-grid compact">
              {mostReadArticles.map((article) => (
                <article
                  className="story"
                  key={`popular-${article.id}`}
                >
                  <Link
                    href={`/journal/${article.slug}`}
                    className="story-art"
                    aria-label={`Read ${article.title}`}
                  >
                    {article.coverImageUrl && (
                      <Image
                        src={article.coverImageUrl}
                        alt={article.coverImageAlt}
                        fill
                        sizes="(max-width: 700px) 100vw, 380px"
                        style={{ objectFit: "cover" }}
                      />
                    )}
                  </Link>

                  <div className="story-meta">
                    <span>
                      {article.categoryName.toUpperCase()}
                    </span>
                  </div>

                  <h2>
                    <Link
                      href={`/journal/${article.slug}`}
                    >
                      {article.title}
                    </Link>
                  </h2>

                  <p className="story-author">
                    <Link href={`/authors/${article.authorSlug}`}>
                      {article.authorName}
                    </Link>
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================
          LETTER — below the fold, after Most Read
          ===================================================== */}

      <section className="newsletter newsletter-quiet" id="letter">
        <p>
          THE LETTER
        </p>

        <h2>
          A thoughtful dispatch from Bihar.
        </h2>

        <NewsletterForm />
      </section>

      <Footer />
    </main>
  );
}
