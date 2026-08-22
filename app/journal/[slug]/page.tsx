import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { renderArticleContent } from "../../../lib/render-content";
import { readingTimeMinutes } from "../../../lib/content-model";
import Footer from "../../components/Footer";
import ReadingProgress from "../../components/ReadingProgress";

type Article = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  content: unknown;
  status: string;
  published_at: string | null;
  author_id: string | null;
  category_id: string | null;
  cover_image_id: string | null;
};

type Author = {
  id: string;
  name: string;
  bio: string | null;
  avatar_url: string | null;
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

type RecommendedArticle = {
  id: string;
  title: string;
  slug: string;
  coverImageUrl: string | null;
};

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

export default async function Article({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createClient();

  /*
   * =====================================================
   * ARTICLE
   * =====================================================
   */

  const {
    data: article,
    error: articleError,
  } = await supabase
    .from("articles")
    .select(
      `
        id,
        title,
        subtitle,
        slug,
        content,
        status,
        published_at,
        author_id,
        category_id,
        cover_image_id
      `
    )
    .eq("slug", params.slug)
    .eq("status", "published")
    .single();

  if (articleError || !article) {
    notFound();
  }

  const typedArticle =
    article as Article;

  /*
   * =====================================================
   * AUTHOR
   * =====================================================
   */

  let author: Author | null = null;

  if (typedArticle.author_id) {
    const { data: authorData } =
      await supabase
        .from("authors")
        .select(
          "id, name, bio, avatar_url"
        )
        .eq(
          "id",
          typedArticle.author_id
        )
        .single();

    author = authorData;
  }

  /*
   * =====================================================
   * CATEGORY
   * =====================================================
   */

  let category: Category | null = null;

  if (typedArticle.category_id) {
    const { data: categoryData } =
      await supabase
        .from("categories")
        .select(
          "id, name, slug"
        )
        .eq(
          "id",
          typedArticle.category_id
        )
        .single();

    category = categoryData;
  }

  /*
   * =====================================================
   * COVER IMAGE
   * =====================================================
   */

  let coverImage: Media | null = null;
  let coverImageUrl: string | null = null;

  if (typedArticle.cover_image_id) {
    const { data: mediaData } =
      await supabase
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
        .eq(
          "id",
          typedArticle.cover_image_id
        )
        .single();

    coverImage = mediaData;

    if (coverImage?.storage_path) {
      coverImageUrl = makePublicUrl(
        supabase,
        coverImage.storage_path
      );
    }
  }

  /*
   * =====================================================
   * MORE STORIES — related by section first, recency fills
   * the remainder (Phase 2 discovery behaviour).
   * =====================================================
   */

  type RecommendationRow = {
    id: string;
    title: string;
    slug: string;
    cover_image_id: string | null;
    published_at: string | null;
  };

  const recommendationFields = `
        id,
        title,
        slug,
        cover_image_id,
        published_at
      `;

  const collected = new Map<string, RecommendationRow>();

  if (typedArticle.category_id) {
    const { data: sameCategory } = await supabase
      .from("articles")
      .select(recommendationFields)
      .eq("status", "published")
      .eq("category_id", typedArticle.category_id)
      .neq("id", typedArticle.id)
      .order("published_at", {
        ascending: false,
        nullsFirst: false,
      })
      .limit(3);

    ((sameCategory ?? []) as RecommendationRow[]).forEach((row) =>
      collected.set(row.id, row)
    );
  }

  if (collected.size < 3) {
    const excludeIds = Array.from(collected.keys());
    excludeIds.unshift(typedArticle.id);

    const { data: latestOthers } = await supabase
      .from("articles")
      .select(recommendationFields)
      .eq("status", "published")
      .not("id", "in", `(${excludeIds.join(",")})`)
      .order("published_at", {
        ascending: false,
        nullsFirst: false,
      })
      .limit(3 - collected.size);

    ((latestOthers ?? []) as RecommendationRow[]).forEach((row) =>
      collected.set(row.id, row)
    );
  }

  const recommendations = Array.from(collected.values());

  const recommendationMediaIds =
    Array.from(
      new Set(
        recommendations
          .map(
            (item) =>
              item.cover_image_id
          )
          .filter(
            (id): id is string =>
              Boolean(id)
          )
      )
    );

  let recommendationMedia: Media[] =
    [];

  if (
    recommendationMediaIds.length >
    0
  ) {
    const {
      data: mediaData,
    } = await supabase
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
      .in(
        "id",
        recommendationMediaIds
      );

    recommendationMedia =
      (mediaData ?? []) as Media[];
  }

  const recommendationMediaMap =
    new Map(
      recommendationMedia.map(
        (media) => [media.id, media]
      )
    );

  const moreStories: RecommendedArticle[] =
    recommendations.map((item) => {
      const media = item.cover_image_id
        ? recommendationMediaMap.get(
            item.cover_image_id
          )
        : undefined;

      return {
        id: item.id,
        title: item.title,
        slug: item.slug,
        coverImageUrl: makePublicUrl(
          supabase,
          media?.storage_path ?? null
        ),
      };
    });

  /*
   * =====================================================
   * CONTENT (shared dual-format renderer)
   * =====================================================
   */

  const renderedContent =
    await renderArticleContent(
      typedArticle.content,
      supabase
    );

  /*
   * View counting (migration 0002). Fire-and-forget: if the
   * migration isn't applied yet the RPC errors silently.
   */
  void Promise.resolve(
    supabase.rpc("increment_article_views", {
      p_slug: typedArticle.slug,
    })
  ).catch(() => undefined);

  const readMinutes = readingTimeMinutes(
    typedArticle.content
  );

  const authorName =
    author?.name ??
    "Project Bihar";

  const categoryName =
    category?.name ??
    "Bihar’s Future";

  /*
   * =====================================================
   * PAGE
   * =====================================================
   */

  return (
    <main>
      <ReadingProgress />

      {/* =====================================================
          HEADER
          ===================================================== */}

      <header className="publication-header">
        <Link
          href="/"
          className="menu-button"
          aria-label="Back to Project Bihar"
        >
          ←
        </Link>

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

      {/* =====================================================
          ARTICLE INTRO
          ===================================================== */}

      <section className="article-intro publication-width">
        <div>
          <p className="kicker">
            ESSAY ·{" "}
            {categoryName.toUpperCase()}
          </p>

          <h1>
            {typedArticle.title}
          </h1>

          {typedArticle.subtitle && (
            <p className="article-subtitle">
              {typedArticle.subtitle}
            </p>
          )}
        </div>

        <div className="article-art">
          {coverImageUrl ? (
            <>
              <img
                src={coverImageUrl}
                alt={
                  coverImage?.alt_text ??
                  typedArticle.title
                }
              />

              {(coverImage?.caption ||
                coverImage?.credit) && (
                <div className="article-image-meta">
                  <span className="article-image-caption">
                    {coverImage.caption ?? ""}
                  </span>

                  <span className="article-image-credit">
                    {coverImage.credit ?? ""}
                  </span>
                </div>
              )}
            </>
          ) : (
            <span>
              Project Bihar · 2026
            </span>
          )}
        </div>
      </section>

      {/* =====================================================
          ARTICLE META
          ===================================================== */}

      <section className="article-meta">
        <p>
          BY {authorName.toUpperCase()}
        </p>

        <p>
          {typedArticle.published_at
            ? new Date(
                typedArticle.published_at
              ).toLocaleDateString(
                "en-GB",
                {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }
              )
            : ""}
        </p>

        <p aria-label="Reading time">
          {readMinutes} min read
        </p>
      </section>

      {/* =====================================================
          ARTICLE BODY
          ===================================================== */}

      <article className="article-body">
        {renderedContent ? (
          renderedContent
        ) : (
          <p className="intro-paragraph">
            This article is being prepared
            for publication.
          </p>
        )}
      </article>

      {/* =====================================================
          MORE STORIES
          ===================================================== */}

      {moreStories.length > 0 && (
        <section className="more-stories">
          <p>
            MORE FROM PROJECT BIHAR
          </p>

          <div className="publication-width">
            {moreStories.map((story) => (
              <Link
                key={story.id}
                href={`/journal/${story.slug}`}
                className="more-card"
              >
                <span
                  className="story-art"
                  style={
                    story.coverImageUrl
                      ? {
                          backgroundImage: `url(${JSON.stringify(
                            story.coverImageUrl
                          )})`,
                        }
                      : undefined
                  }
                />

                <strong>
                  {story.title}
                </strong>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* =====================================================
          FOOTER
          ===================================================== */}

      <Footer />
    </main>
  );
}
