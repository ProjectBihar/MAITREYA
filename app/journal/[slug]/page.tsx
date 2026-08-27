import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createPublicClient } from "../../../lib/supabase/public";
import { BASE_URL } from "../../../lib/site";
import { serializeJsonLd } from "../../../lib/json-ld";
import { authorPublicPath, authorPublicSlug } from "../../../lib/author-url";
import { formatArticleLabel } from "../../../lib/article-format";
import { renderArticleContent } from "../../../lib/render-content";
import { readingTimeMinutes } from "../../../lib/content-model";
import { slugify } from "../../../lib/slug";
import type {
  Article,
  Author,
  Category,
  Media,
  StoryCard,
} from "../../../lib/types";
import Footer from "../../components/Footer";
import PublicHeader from "../../components/PublicHeader";
import ReadingProgress from "../../components/ReadingProgress";
import ViewCounter from "../../components/ViewCounter";
import NewsletterForm from "../../components/NewsletterForm";
import StoryGrid from "../../components/StoryGrid";
import ShareButtons from "../../components/ShareButtons";

/*
 * ISR: article pages are cached and revalidated at most 60s after a
 * request (plus instant invalidation via /api/revalidate on publish).
 * View counting moved to /api/views (client beacon) so caching is safe.
 */
export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const supabase = createPublicClient();

  const { data: article } = await supabase
    .from("articles")
    .select("title, subtitle, slug, status, meta_description")
    .eq("slug", params.slug)
    .eq("status", "published")
    .single();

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

export default async function Article({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createPublicClient();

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
        meta_description,
        corrected_note,
        updated_at,
        format,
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
          "id, name, bio, avatar_url, slug"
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
    author_id: string | null;
    category_id: string | null;
  };

  const recommendationFields = `
        id,
        title,
        slug,
        cover_image_id,
        published_at,
        author_id,
        category_id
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

  const recommendationAuthorIds = Array.from(
    new Set(
      recommendations
        .map((item) => item.author_id)
        .filter((id): id is string => Boolean(id))
    )
  );

  const recommendationCategoryIds = Array.from(
    new Set(
      recommendations
        .map((item) => item.category_id)
        .filter((id): id is string => Boolean(id))
    )
  );

  const [
  { data: recommendationAuthors },
  { data: recommendationCategories },
  ] = await Promise.all([
    recommendationAuthorIds.length > 0
      ? supabase
          .from("authors")
          .select("id, name, slug")
          .in("id", recommendationAuthorIds)
      : Promise.resolve({ data: [] as Author[] }),
    recommendationCategoryIds.length > 0
      ? supabase
          .from("categories")
          .select("id, name")
          .in("id", recommendationCategoryIds)
      : Promise.resolve({ data: [] as Category[] }),
  ]);

  const recommendationAuthorMap = new Map(
    ((recommendationAuthors ?? []) as Author[]).map((row) => [row.id, row])
  );

  const recommendationCategoryMap = new Map(
    ((recommendationCategories ?? []) as Category[]).map((row) => [
      row.id,
      row.name,
    ])
  );

  const moreStories: StoryCard[] = recommendations.map((item) => {
    const media = item.cover_image_id
      ? recommendationMediaMap.get(item.cover_image_id)
      : undefined;
    const author = item.author_id
      ? recommendationAuthorMap.get(item.author_id)
      : undefined;

    return {
      id: item.id,
      title: item.title,
      slug: item.slug,
      subtitle: null,
      published_at: null,
      coverImageUrl: makePublicUrl(
        supabase,
        media?.storage_path ?? null
      ),
      authorName: item.author_id
        ? (author?.name ?? "MAITREYA")
        : "MAITREYA",
      authorSlug: author
        ? authorPublicSlug({
            slug: author.slug,
            name: author.name,
          })
        : undefined,
      categoryName: item.category_id
        ? (recommendationCategoryMap.get(item.category_id) ?? null)
        : null,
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
   * View counting (migration 0002) moved to a client beacon
   * (<ViewCounter /> → /api/views) so this page can be cached.
   */

  const readMinutes = readingTimeMinutes(
    typedArticle.content
  );

  const authorName =
    author?.name ??
    "MAITREYA";

  const categoryName =
    category?.name ??
    "Bihar’s Future";

  const seoDescription =
    (typedArticle.meta_description?.trim() || typedArticle.subtitle) ??
    undefined;

  const correctionDate =
    typedArticle.updated_at
      ? new Date(typedArticle.updated_at).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : null;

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
            "@type": "NewsArticle",
            headline: typedArticle.title,
            description: seoDescription,
            author: author
              ? [
                  {
                    "@type": "Person",
                    name: author.name,
                    url: `${BASE_URL}${authorPublicPath({
                      slug: author.slug,
                      name: author.name,
                    })}`,
                  },
                ]
              : [{ "@type": "Organization", name: "MAITREYA" }],
            publisher: {
              "@type": "Organization",
              name: "MAITREYA",
              url: BASE_URL,
              logo: {
                "@type": "ImageObject",
                url: `${BASE_URL}/icon.svg`,
              },
            },
            datePublished: typedArticle.published_at ?? undefined,
            ...(typedArticle.updated_at
              ? { dateModified: typedArticle.updated_at }
              : {}),
            url: `${BASE_URL}/journal/${typedArticle.slug}`,
            ...(coverImageUrl ? { image: coverImageUrl } : {}),
          }),
        }}
      />

      <ReadingProgress />

      <ViewCounter slug={typedArticle.slug} />

      {/* =====================================================
          HEADER
          ===================================================== */}

      <PublicHeader backHref="/" />

      {/* =====================================================
          ARTICLE INTRO — headline, dek, cover (two-column)
          ===================================================== */}

      <section className="article-intro publication-width">
        <div className="article-intro-copy">
          <h1>{typedArticle.title}</h1>

          {typedArticle.subtitle && (
            <p className="article-subtitle">{typedArticle.subtitle}</p>
          )}

          {typedArticle.corrected_note && (
            <p className="article-correction">
              <strong>Correction</strong> ({correctionDate ?? "updated"}):{" "}
              {typedArticle.corrected_note}
            </p>
          )}
        </div>

        <div className="article-art">
          {coverImageUrl ? (
            <Image
              src={coverImageUrl}
              alt={coverImage?.alt_text ?? typedArticle.title}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 900px"
              style={{ objectFit: "cover" }}
            />
          ) : (
            <span>{"MAITREYA \u00b7 2026"}</span>
          )}
        </div>

        {coverImageUrl &&
          (coverImage?.caption || coverImage?.credit) && (
            <div className="article-image-meta article-intro-meta">
              <span className="article-image-caption">
                {coverImage.caption ?? ""}
              </span>
              <span className="article-image-credit">
                {coverImage.credit ?? ""}
              </span>
            </div>
          )}
      </section>

      <section className="article-meta">
        <p>
          BY{" "}
          {author?.slug ? (
            <Link href={`/authors/${author.slug}`}>
              {authorName.toUpperCase()}
            </Link>
          ) : (
            authorName.toUpperCase()
          )}
        </p>

        {typedArticle.published_at && (
          <p>
            <time dateTime={typedArticle.published_at}>
              {new Date(typedArticle.published_at).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </time>
          </p>
        )}

        <p aria-label="Reading time">{readMinutes} min read</p>
      </section>

      <p className="article-stance publication-width">
        {formatArticleLabel(typedArticle.format).toUpperCase()} ·{" "}
        {categoryName.toUpperCase()}
      </p>

      <article
        id="article-content"
        tabIndex={-1}
        className="article-body"
      >
        {renderedContent ? (
          renderedContent
        ) : (
          <p className="intro-paragraph">
            This article is being prepared
            for publication.
          </p>
        )}
      </article>

      <ShareButtons slug={typedArticle.slug} title={typedArticle.title} />

      {/* =====================================================
          SUBSCRIBE CTA — once, after the essay
          ===================================================== */}

      <div className="article-subscribe-divider" aria-hidden="true" />

      <section className="article-subscribe">
        <p className="article-subscribe-label">STAY WITH MAITREYA</p>
        <h2>A thoughtful dispatch from Bihar.</h2>
        <NewsletterForm />
      </section>

      {/* =====================================================
          MORE STORIES — same StoryGrid as the landing page
          ===================================================== */}

      {moreStories.length > 0 && (
        <section className="more-stories">
          <h2 className="more-stories-label">MORE FROM MAITREYA</h2>

          <div className="publication-width">
            <StoryGrid stories={moreStories} emptyMessage="" variant="home" />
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
