import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { Footer } from "../../page";

type ContentBlock =
  | {
      type: "paragraph";
      text: string;
    }
  | {
      type: "heading";
      text: string;
    }
  | {
      type: "quote";
      text: string;
    }
  | {
      type: "image";
      url: string;
      alt?: string;
      caption?: string;
    };

type Article = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  content: unknown;
  status: string;
  published_at: string | null;
};

function isContentBlock(value: unknown): value is ContentBlock {
  if (!value || typeof value !== "object") {
    return false;
  }

  const block = value as Record<string, unknown>;

  if (typeof block.type !== "string") {
    return false;
  }

  if (
    block.type === "paragraph" ||
    block.type === "heading" ||
    block.type === "quote"
  ) {
    return typeof block.text === "string";
  }

  if (block.type === "image") {
    return typeof block.url === "string";
  }

  return false;
}

function renderContent(content: unknown) {
  if (!Array.isArray(content)) {
    return null;
  }

  const blocks = content.filter(isContentBlock);

  if (blocks.length === 0) {
    return null;
  }

  return blocks.map((block, index) => {
    if (block.type === "paragraph") {
      return (
        <p key={index}>
          {block.text}
        </p>
      );
    }

    if (block.type === "heading") {
      return (
        <h2 key={index}>
          {block.text}
        </h2>
      );
    }

    if (block.type === "quote") {
      return (
        <blockquote key={index}>
          “{block.text}”
        </blockquote>
      );
    }

    if (block.type === "image") {
      return (
        <figure key={index}>
          <img
            src={block.url}
            alt={block.alt ?? ""}
          />

          {block.caption && (
            <figcaption>
              {block.caption}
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

  const { data: article, error } = await supabase
    .from("articles")
    .select(
      "id, title, subtitle, slug, content, status, published_at"
    )
    .eq("slug", params.slug)
    .eq("status", "published")
    .single();

  if (error || !article) {
    notFound();
  }

  const typedArticle = article as Article;

  const renderedContent = renderContent(
    typedArticle.content
  );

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
            ESSAY · BIHAR’S FUTURE
          </p>

          <h1>{typedArticle.title}</h1>

          {typedArticle.subtitle && (
            <p className="article-subtitle">
              {typedArticle.subtitle}
            </p>
          )}
        </div>

        <div className="article-art">
          <span>
            Project Bihar · 2026
          </span>
        </div>
      </section>

      {/* =====================================================
          ARTICLE META
          ===================================================== */}

      <section className="article-meta">
        <p>BY PROJECT BIHAR</p>

        <p>
          {typedArticle.published_at
            ? new Date(
                typedArticle.published_at
              ).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })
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
            This article is being prepared for
            publication.
          </p>
        )}
      </article>

      {/* =====================================================
          MORE STORIES
          ===================================================== */}

      <section className="more-stories">
        <p>MORE FROM PROJECT BIHAR</p>

        <div className="publication-width">
          <Link
            href="/journal/industrial-confidence"
            className="more-card"
          >
            <span className="story-art industrial-confidence" />

            <strong>
              The quiet return of industrial confidence
            </strong>
          </Link>

          <Link
            href="/journal/aspiration-map"
            className="more-card"
          >
            <span className="story-art aspiration-map" />

            <strong>
              The aspiration map is changing
            </strong>
          </Link>

          <Link
            href="/journal/river-republic"
            className="more-card"
          >
            <span className="story-art river-republic" />

            <strong>
              A river, a republic, a memory
            </strong>
          </Link>
        </div>
      </section>

      {/* =====================================================
          FOOTER
          ===================================================== */}

      <Footer />
    </main>
  );
}