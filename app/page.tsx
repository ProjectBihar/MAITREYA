import Link from "next/link";
import { createClient } from "../lib/supabase/server";
import Footer from "./components/Footer";

type Article = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  status: string;
  published_at: string | null;
  author_id: string | null;
  category_id: string | null;
  cover_image_id: string | null;

  // Editorial ordering
  featured: boolean;
  editorial_order: number;
};

type Author = {
  id: string;
  name: string;
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

type Media = {
  id: string;
  filename: string;
  storage_path: string;
  alt_text: string | null;
  caption: string | null;
  credit: string | null;
};

type ArticleWithData = Article & {
  authorName: string;
  categoryName: string;
  coverImageUrl: string | null;
  coverImageAlt: string;
};

function Header() {
  return (
    <header className="publication-header">
      <button
        className="menu-button"
        type="button"
        aria-label="Menu"
      >
        <i />
        <i />
        <i />
      </button>

      <Link
        href="/"
        className="publication-logo"
        aria-label="Project Bihar Journal home"
      >
        Project Bihar Journal
      </Link>

      <div className="publication-actions">
        <a
          href="https://x.com/ProjectBihar"
          target="_blank"
          rel="noopener noreferrer"
        >
          Follow
        </a>
      </div>
    </header>
  );
}

function makePublicUrl(
  supabase: ReturnType<typeof createClient>,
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

function getPublishedTimestamp(
  publishedAt: string | null
) {
  if (!publishedAt) {
    return 0;
  }

  const timestamp = new Date(
    publishedAt
  ).getTime();

  return Number.isNaN(timestamp)
    ? 0
    : timestamp;
}

function sortArticlesForHomepage(
  articles: Article[]
) {
  return [...articles].sort((a, b) => {
    /*
     * =====================================================
     * 1. FEATURED ARTICLES FIRST
     * =====================================================
     */

    const featuredA = a.featured ? 1 : 0;
    const featuredB = b.featured ? 1 : 0;

    if (featuredA !== featuredB) {
      return featuredB - featuredA;
    }

    /*
     * =====================================================
     * 2. EDITORIAL ORDER
     * =====================================================
     *
     * Lower numbers have higher priority.
     *
     * Example:
     *
     * editorial_order = 1
     * comes before
     * editorial_order = 2
     */

    const orderA =
      Number.isFinite(a.editorial_order)
        ? a.editorial_order
        : 0;

    const orderB =
      Number.isFinite(b.editorial_order)
        ? b.editorial_order
        : 0;

    if (orderA !== orderB) {
      return orderA - orderB;
    }

    /*
     * =====================================================
     * 3. PUBLICATION DATE
     * =====================================================
     *
     * If two articles have the same featured state
     * and the same editorial order, the newer article
     * comes first.
     */

    return (
      getPublishedTimestamp(b.published_at) -
      getPublishedTimestamp(a.published_at)
    );
  });
}

export default async function Home() {
  const supabase = createClient();

  /*
   * =====================================================
   * PUBLISHED ARTICLES
   * =====================================================
   *
   * We deliberately fetch the published articles without
   * relying on Supabase to decide the editorial order.
   *
   * The ordering is applied explicitly below in
   * sortArticlesForHomepage().
   */

  const {
    data: articles,
    error: articlesError,
  } = await supabase
    .from("articles")
    .select(
      `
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
      `
    )
    .eq("status", "published");

  if (articlesError) {
    console.error(
      "Failed to load articles:",
      articlesError
    );

    return (
      <main>
        <Header />

        <section className="publication-width">
          <div
            style={{
              padding: "120px 0",
              textAlign: "center",
            }}
          >
            <p className="kicker">
              PROJECT BIHAR JOURNAL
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

  /*
   * =====================================================
   * APPLY EDITORIAL ORDER
   * =====================================================
   */

  const publishedArticles = sortArticlesForHomepage(
    (articles ?? []) as Article[]
  );

  /*
   * =====================================================
   * RELATED DATA
   * =====================================================
   */

  const authorIds = Array.from(
    new Set(
      publishedArticles
        .map((article) => article.author_id)
        .filter(
          (id): id is string => Boolean(id)
        )
    )
  );

  const categoryIds = Array.from(
    new Set(
      publishedArticles
        .map((article) => article.category_id)
        .filter(
          (id): id is string => Boolean(id)
        )
    )
  );

  const mediaIds = Array.from(
    new Set(
      publishedArticles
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
          .select("id, name")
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
    publishedArticles.map((article) => {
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
          author?.name ?? "Project Bihar",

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
   *
   * At this point articlesWithData has already been
   * sorted according to the editorial rules.
   *
   * Therefore index 0 is the editorial lead.
   */

  const leadArticle =
    articlesWithData[0] ?? null;

  const remainingArticles =
    articlesWithData.slice(1);

  /*
   * =====================================================
   * MOST READ — real popularity when available
   * =====================================================
   *
   * Prefers Supabase `view_count` ordering (migration 0002).
   * Until that migration is applied the query fails and we fall
   * back to recent-published minus the lead story, which also
   * fixes the historical duplicate-the-lead bug.
   */

  let mostRead: ArticleWithData[] = [];

  try {
    const { data: popularRows, error: popularError } =
      await supabase
        .from("articles")
        .select("id")
        .eq("status", "published")
        .order("view_count", {
          ascending: false,
        })
        .limit(8);

    if (!popularError && popularRows && popularRows.length > 0) {
      const byId = new Map(
        articlesWithData.map((article) => [article.id, article])
      );

      mostRead = popularRows
        .map((row) => byId.get((row as { id: string }).id))
        .filter(
          (article): article is ArticleWithData =>
            Boolean(article) &&
            article!.id !== leadArticle?.id
        )
        .slice(0, 3);
    }
  } catch {
    mostRead = [];
  }

  if (mostRead.length < 3) {
    mostRead = articlesWithData
      .filter(
        (article) =>
          article.id !== leadArticle?.id &&
          !mostRead.some((chosen) => chosen.id === article.id)
      )
      .slice(0, 3 - mostRead.length);
  }

  /*
   * =====================================================
   * PAGE
   * =====================================================
   */

  return (
    <main>
      {/* =====================================================
          HEADER
          ===================================================== */}

      <Header />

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
              {leadArticle.authorName.toUpperCase()}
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
            style={
              leadArticle.coverImageUrl
                ? {
                    backgroundImage: `url(${JSON.stringify(
                      leadArticle.coverImageUrl
                    )})`,
                  }
                : undefined
            }
          >
            {!leadArticle.coverImageUrl && (
              <span>
                Project Bihar Journal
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
                style={
                  article.coverImageUrl
                    ? {
                        backgroundImage: `url(${JSON.stringify(
                          article.coverImageUrl
                        )})`,
                      }
                    : undefined
                }
              />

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
                {article.authorName}
              </p>
            </article>
          ))}
        </section>
      )}

      {/* =====================================================
          MOST READ
          ===================================================== */}

      {mostRead.length > 0 && (
        <section className="collection">
          <div className="publication-width">
            <p className="collection-label">
              MOST READ
            </p>

            <div className="story-grid compact">
              {mostRead
                .map((article) => (
                  <article
                    className="story"
                    key={`popular-${article.id}`}
                  >
                    <Link
                      href={`/journal/${article.slug}`}
                      className="story-art"
                      aria-label={`Read ${article.title}`}
                      style={
                        article.coverImageUrl
                          ? {
                              backgroundImage: `url(${JSON.stringify(
                                article.coverImageUrl
                              )})`,
                            }
                          : undefined
                      }
                    />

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
                      {article.authorName}
                    </p>
                  </article>
                ))}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================
          NEWSLETTER
          ===================================================== */}

      <section className="newsletter">
        <p>
          PROJECT BIHAR JOURNAL LETTER
        </p>

        <h2>
          A thoughtful dispatch from Bihar.
        </h2>

        <form>
          <input
            type="email"
            aria-label="Email address"
            placeholder="Email address"
          />

          <button type="submit">
            Subscribe
          </button>
        </form>
      </section>

      <Footer />
    </main>
  );
}