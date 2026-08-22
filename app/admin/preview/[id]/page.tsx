import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PreviewPageProps = {
  params: {
    id: string;
  };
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
      mediaId: string;
      url?: string;
      alt: string;
      caption: string;
      credit: string;
    };

type Article = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  author_id: string;
  category_id: string;
  status: string;
  content: unknown;
  published_at: string | null;
};

type CoverImage = {
  id: string;
  filename: string;
  storage_path: string;
  alt_text: string | null;
  caption: string | null;
  credit: string | null;
  public_url: string;
};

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

function isContentBlock(value: unknown): value is ContentBlock {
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
      (block.style === "unordered" || block.style === "ordered") &&
      Array.isArray(block.items) &&
      block.items.every((item) => typeof item === "string")
    );
  }

  if (block.type === "link") {
    return (
      typeof block.text === "string" &&
      typeof block.url === "string"
    );
  }

  if (block.type === "image") {
    return (
      typeof block.mediaId === "string" &&
      typeof block.alt === "string" &&
      typeof block.caption === "string" &&
      typeof block.credit === "string"
    );
  }

  return false;
}

export default async function ArticlePreviewPage({
  params,
}: PreviewPageProps) {
  const supabase = createClient();

  const { data: article, error: articleError } =
    await supabase
      .from("articles")
      .select(
        `
          id,
          title,
          subtitle,
          slug,
          author_id,
          category_id,
          status,
          content,
          published_at
        `
      )
      .eq("id", params.id)
      .single();

  if (articleError || !article) {
    notFound();
  }

  const typedArticle = article as Article;

  const [{ data: author }, { data: category }] =
    await Promise.all([
      supabase
        .from("authors")
        .select("id, name")
        .eq("id", typedArticle.author_id)
        .single(),

      supabase
        .from("categories")
        .select("id, name, slug")
        .eq("id", typedArticle.category_id)
        .single(),
    ]);

  let coverImage: CoverImage | null = null;

  const { data: articleWithCover } = await supabase
    .from("articles")
    .select("cover_image_id")
    .eq("id", typedArticle.id)
    .single();

  const coverImageId =
    articleWithCover?.cover_image_id ?? null;

  if (coverImageId) {
    const { data: media } = await supabase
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
      .eq("id", coverImageId)
      .single();

    if (media) {
      const { data: publicUrlData } =
        supabase.storage
          .from("article-images")
          .getPublicUrl(media.storage_path);

      coverImage = {
        id: media.id,
        filename: media.filename,
        storage_path: media.storage_path,
        alt_text: media.alt_text,
        caption: media.caption,
        credit: media.credit,
        public_url: publicUrlData.publicUrl,
      };
    }
  }

  const rawContent = Array.isArray(typedArticle.content)
    ? typedArticle.content.filter(isContentBlock)
    : [];

  const inlineMediaIds = Array.from(
    new Set(
      rawContent
        .filter((block) => block.type === "image")
        .map((block) => block.mediaId)
    )
  );

  let inlineMediaMap = new Map<string, string>();

  if (inlineMediaIds.length > 0) {
    const { data: inlineMedia } = await supabase
      .from("media")
      .select("id, storage_path")
      .in("id", inlineMediaIds);

    inlineMediaMap = new Map(
      (inlineMedia ?? []).map((media) => [
        media.id as string,
        supabase.storage
          .from("article-images")
          .getPublicUrl(media.storage_path).data.publicUrl,
      ])
    );
  }

  const content: ContentBlock[] = rawContent.map((block) => {
    if (block.type !== "image") {
      return block;
    }

    return {
      ...block,
      ...(inlineMediaMap.get(block.mediaId)
        ? { url: inlineMediaMap.get(block.mediaId) }
        : {}),
    };
  });

  const formattedDate = typedArticle.published_at
    ? new Date(typedArticle.published_at).toLocaleDateString(
        "en-GB",
        {
          day: "numeric",
          month: "long",
          year: "numeric",
        }
      )
    : "Not yet published";

  return (
    <main className="article-page">
      <div
        style={{
          width: "100%",
          background: "#151515",
          color: "#fff",
          padding: "12px 16px",
          textAlign: "center",
          fontSize: "12px",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
        }}
      >
        Preview · {typedArticle.status}
      </div>

      <header className="publication-header">
        <Link
          href={`/admin/edit/${typedArticle.slug}`}
          className="publication-logo"
          aria-label="Back to article editor"
        >
          Project Bihar Journal
        </Link>

        <div className="publication-actions">
          <Link href={`/admin/edit/${typedArticle.slug}`}>
            Back to editor
          </Link>
        </div>
      </header>

      <main className="publication-width">
        <article>
          <header className="article-intro">
            <div>
              <p className="kicker">
                {category?.name
                  ? category.name.toUpperCase()
                  : "PROJECT BIHAR JOURNAL"}
              </p>

              <h1>{typedArticle.title}</h1>

              {typedArticle.subtitle && (
                <p className="article-subtitle">
                  {typedArticle.subtitle}
                </p>
              )}

              <div className="article-byline">
                <span>
                  BY {author?.name ?? "PROJECT BIHAR"}
                </span>

                <span>{formattedDate}</span>
              </div>
            </div>

            {coverImage && (
              <figure className="article-art">
                <img
                  src={coverImage.public_url}
                  alt={
                    coverImage.alt_text ??
                    typedArticle.title
                  }
                />

                {(coverImage.caption || coverImage.credit) && (
                  <figcaption className="article-image-meta">
                    <span className="article-image-caption">
                      {coverImage.caption ?? ""}
                    </span>

                    <span className="article-image-credit">
                      {coverImage.credit ?? ""}
                    </span>
                  </figcaption>
                )}
              </figure>
            )}
          </header>

          <div className="article-body">
            {content.map((block, index) => {
              if (block.type === "heading") {
                return <h2 key={index}>{block.text}</h2>;
              }

              if (block.type === "quote") {
                return (
                  <blockquote key={index}>
                    {block.text}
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
                      target={
                        isExternal ? "_blank" : undefined
                      }
                      rel={
                        isExternal
                          ? "noopener noreferrer"
                          : undefined
                      }
                    >
                      {block.text}
                    </a>
                  </p>
                );
              }

              if (block.type === "image") {
                if (!block.url) {
                  return null;
                }

                return (
                  <figure
                    key={index}
                    className="article-inline-image"
                  >
                    <img
                      src={block.url}
                      alt={block.alt}
                    />

                    {(block.caption || block.credit) && (
                      <figcaption className="article-inline-image-meta">
                        {block.caption && (
                          <span className="article-inline-image-caption">
                            {block.caption}
                          </span>
                        )}

                        {block.credit && (
                          <span className="article-inline-image-credit">
                            {block.credit}
                          </span>
                        )}
                      </figcaption>
                    )}
                  </figure>
                );
              }

              return (
                <p key={index}>
                  {renderInlineText(block.text)}
                </p>
              );
            })}
          </div>
        </article>
      </main>
    </main>
  );
}
