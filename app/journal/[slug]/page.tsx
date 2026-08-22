import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import Footer from "../../components/Footer";

type ContentBlock =
  | {
      type: "paragraph" | "heading" | "quote";
      text: string;
    }
  | {
      type: "list";
      style: "unordered" | "ordered";
      items: string[];
    }
  | {
      type: "link";
      text: string;
      url: string;
    }
  | {
      type: "image";
      mediaId?: string;
      url?: string;
      alt?: string;
      caption?: string;
      credit?: string;
    };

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


function renderInlineText(
  text: string
): ReactNode[] {
  const pattern = /\[([^\]]+)\]\(([^)]+)\)|\*([^*]+)\*/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    if (match[1] !== undefined && match[2] !== undefined) {
      const href = getSafeLinkUrl(match[2]);

      if (!href) {
        parts.push(match[0]);
      } else {
        const isExternal = /^https?:\/\//i.test(href);

        parts.push(
          <a
            key={`inline-link-${match.index}`}
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={
              isExternal
                ? "noopener noreferrer"
                : undefined
            }
          >
            {renderInlineText(match[1])}
          </a>
        );
      }
    } else if (match[3] !== undefined) {
      parts.push(
        <em key={`inline-italic-${match.index}`}>
          {match[3]}
        </em>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function isContentBlock(
  value: unknown
): value is ContentBlock {
  if (!value || typeof value !== "object") {
    return false;
  }

  const block = value as Record<string, unknown>;

  if (
    block.type === "paragraph" ||
    block.type === "heading" ||
    block.type === "quote"
  ) {
    return typeof block.text === "string";
  }

  if (block.type === "list") {
    return (
      (block.style === "unordered" ||
        block.style === "ordered") &&
      Array.isArray(block.items) &&
      block.items.every(
        (item) => typeof item === "string"
      )
    );
  }

  if (block.type === "link") {
    return (
      typeof block.text === "string" &&
      typeof block.url === "string"
    );
  }

  if (block.type === "image") {
    return typeof block.url === "string";
  }

  return false;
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

function getSafeLinkUrl(value: string) {
  const url = value.trim();

  if (!url) {
    return null;
  }

  if (url.startsWith("/") || url.startsWith("#")) {
    return url;
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return null;
}

function renderInlineFormatting(
  text: string
) {
  const parts = text.split(
    /(\*\*.*?\*\*|\*.*?\*|\[.*?\]\(.*?\))/g
  );

  return parts.map((part, index) => {
    if (
      part.startsWith("**") &&
      part.endsWith("**")
    ) {
      return (
        <strong key={index}>
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (
      part.startsWith("*") &&
      part.endsWith("*") &&
      !part.startsWith("**")
    ) {
      return (
        <em key={index}>
          {part.slice(1, -1)}
        </em>
      );
    }

    const linkMatch =
      part.match(/\[(.*?)\]\((.*?)\)/);

    if (linkMatch) {
      return (
        <a
          key={index}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="article-inline-link"
        >
          {linkMatch[1]}
        </a>
      );
    }

    return part;
  });
}

async function renderContent(
  content: unknown,
  supabase: ReturnType<typeof createClient>
) {
  if (!Array.isArray(content)) {
    return null;
  }

  const blocks = content.filter(isContentBlock);

  if (blocks.length === 0) {
    return null;
  }

  const inlineMediaIds = Array.from(
    new Set(
      blocks
        .filter(
          (
            block
          ): block is Extract<
            ContentBlock,
            { type: "image" }
          > =>
            block.type === "image" &&
            typeof block.mediaId === "string" &&
            block.mediaId.length > 0
        )
        .map((block) => block.mediaId as string)
    )
  );

  let mediaMap = new Map<string, Media>();

  if (inlineMediaIds.length > 0) {
    const { data: mediaData } = await supabase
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
      .in("id", inlineMediaIds);

    mediaMap = new Map(
      ((mediaData ?? []) as Media[]).map(
        (media) => [media.id, media]
      )
    );
  }

  return blocks.map((block, index) => {
    if (block.type === "paragraph") {
      return (
        <p key={index}>
          {renderInlineText(block.text)}
        </p>
      );
    }

    if (block.type === "heading") {
      return (
        <h2 key={index}>
          {renderInlineFormatting(block.text)}
        </h2>
      );
    }

    if (block.type === "quote") {
      return (
        <blockquote key={index}>
  {renderInlineFormatting(block.text)}
</blockquote>
      );
    }

    if (block.type === "list") {
      const ListTag =
        block.style === "ordered" ? "ol" : "ul";

      return (
        <ListTag key={index}>
          {block.items.map((item, itemIndex) => (
            <li key={itemIndex}>{item}</li>
          ))}
        </ListTag>
      );
    }

    if (block.type === "link") {
      const href = getSafeLinkUrl(block.url);

      if (!href) {
        return null;
      }

      const isExternal = /^https?:\/\//i.test(href);

      return (
        <p key={index}>
          <a
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
          >
            {block.text}
          </a>
        </p>
      );
    }

    if (block.type === "image") {
      const media =
        block.mediaId
          ? mediaMap.get(block.mediaId)
          : undefined;

      const imageUrl =
        media?.storage_path
          ? makePublicUrl(
              supabase,
              media.storage_path
            )
          : block.url ?? null;

      if (!imageUrl) {
        return null;
      }

      const alt =
        block.alt ??
        media?.alt_text ??
        "";

      const caption =
        block.caption ??
        media?.caption ??
        "";

      const credit =
        block.credit ??
        media?.credit ??
        "";

      return (
        <figure
          key={index}
          className="article-inline-image"
        >
          <img
            src={imageUrl}
            alt={alt}
          />

          {(caption || credit) && (
            <figcaption className="article-inline-image-meta">
              {caption && (
                <span className="article-inline-image-caption">
                  {caption}
                </span>
              )}

              {credit && (
                <span className="article-inline-image-credit">
                  {credit}
                </span>
              )}
            </figcaption>
          )}
        </figure>
      );
    }

    return null;
  });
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
   * MORE STORIES
   * =====================================================
   */

  const {
    data: recommendationArticles,
  } = await supabase
    .from("articles")
    .select(
      `
        id,
        title,
        slug,
        cover_image_id,
        published_at
      `
    )
    .eq("status", "published")
    .neq("id", typedArticle.id)
    .order("published_at", {
      ascending: false,
      nullsFirst: false,
    })
    .limit(3);

  const recommendations =
    (recommendationArticles ??
      []) as Array<{
      id: string;
      title: string;
      slug: string;
      cover_image_id: string | null;
      published_at: string | null;
    }>;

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
   * CONTENT
   * =====================================================
   */

  const renderedContent =
    await renderContent(
      typedArticle.content,
      supabase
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
              {/* Keep the existing image element and its
                  existing CSS geometry completely unchanged. */}
              <img
                src={coverImageUrl}
                alt={
                  coverImage?.alt_text ??
                  typedArticle.title
                }
              />

              {/* Caption and credit sit below the existing
                  image, without changing its dimensions. */}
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

        <div aria-label="Share article">
          <span aria-hidden="true">
            ◯
          </span>

          &nbsp;

          <span aria-hidden="true">
            ◯
          </span>

          &nbsp;

          <span aria-hidden="true">
            ◯
          </span>
        </div>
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
