/**
 * Shared article-content renderer.
 *
 * Renders BOTH storage formats (see lib/content-model.ts) to React,
 * resolving media records (src / alt / caption / credit) from Supabase.
 * Used by the public article page and the admin preview page â€” one
 * renderer, identical output everywhere.
 */

import type { ReactNode } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import Image from "next/image";
import {
  collectMediaIds,
  ensureTiptapDoc,
  getSafeLinkUrl,
  isLegacyBlocks,
  parseInlineSegments,
  type ArticleContent,
  type InlineMarks,
  type LegacyBlock,
  type TiptapDoc,
  type TiptapNode,
  type TiptapTextNode,
} from "./content-model";
import { getSafePublicImageSrc } from "./media-safety";

export type MediaRecord = {
  id: string;
  filename: string;
  storage_path: string;
  alt_text: string | null;
  caption: string | null;
  credit: string | null;
};

type AppSupabase = SupabaseClient;

async function fetchMediaMap(
  supabase: AppSupabase,
  content: ArticleContent
): Promise<Map<string, MediaRecord>> {
  const ids = collectMediaIds(content);

  if (ids.length === 0 || !supabase) {
    return new Map();
  }

  const { data } = await supabase
    .from("media")
    .select("id, filename, storage_path, alt_text, caption, credit")
    .in("id", ids);

  const rows = (data ?? []) as unknown as MediaRecord[];

  return new Map(rows.map((row) => [row.id, row]));
}

function publicUrl(supabase: AppSupabase, storagePath: string): string {
  return supabase.storage.from("article-images").getPublicUrl(storagePath).data
    .publicUrl;
}

function renderMarkedText(
  text: string,
  marks: InlineMarks | undefined,
  keyPrefix: string
): ReactNode {
  let node: ReactNode = text;

  (marks ?? []).forEach((mark, index) => {
    const key = `${keyPrefix}-m${index}`;

    if (mark.type === "bold") {
      node = <strong key={key}>{node}</strong>;
    } else if (mark.type === "italic") {
      node = <em key={key}>{node}</em>;
    } else if (mark.type === "link") {
      const href = getSafeLinkUrl(mark.attrs.href);

      if (!href) return;

      const external = /^https?:\/\//i.test(href);

      node = (
        <a
          key={key}
          href={href}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
        >
          {node}
        </a>
      );
    }
  });

  return node;
}

/* ------------------------------------------------------------------ */
/* Tiptap JSON rendering                                               */
/* ------------------------------------------------------------------ */

type RenderContext = {
  supabase: AppSupabase;
  mediaMap: Map<string, MediaRecord>;
};

function renderTiptapInline(
  nodes: TiptapNode[],
  ctx: RenderContext
): ReactNode[] {
  return nodes.map((node, index) => {
    if (node.type === "text") {
      return renderMarkedText(
        node.text,
        node.marks,
        `t${index}`
      ) as ReactNode;
    }

    if (node.type === "hardBreak") {
      return <br key={`b${index}`} />;
    }

    if (node.type === "footnoteReference") {
      const number = Math.max(1, Number(node.attrs?.number) || 1);
      return (
        <sup
          key={`fnref${index}`}
          id={`fnref-${number}`}
          className="article-footnote-reference"
        >
          <a href={`#fn-${number}`} aria-label={`Footnote ${number}`}>
            {number}
          </a>
        </sup>
      );
    }

    return null;
  });
}

function renderTiptapFigure(
  attrs: Record<string, unknown>,
  ctx: RenderContext,
  key: string
): ReactNode {
  const mediaId = typeof attrs.mediaId === "string" ? attrs.mediaId : null;
  const media = mediaId ? ctx.mediaMap.get(mediaId) : undefined;

  const storageUrl = media?.storage_path
    ? publicUrl(ctx.supabase, media.storage_path)
    : "";

  const rawSrc =
    (typeof attrs.src === "string" && attrs.src) || storageUrl || "";

  const src = getSafePublicImageSrc(rawSrc) ?? getSafePublicImageSrc(storageUrl);

  if (!src) return null;

  const alt =
    (typeof attrs.alt === "string" && attrs.alt) ||
    media?.alt_text ||
    "";
  const caption =
    (typeof attrs.caption === "string" && attrs.caption) ||
    media?.caption ||
    "";
  const credit =
    (typeof attrs.credit === "string" && attrs.credit) ||
    media?.credit ||
    "";

  let optimize = false;
  try {
    optimize = new URL(src).hostname.endsWith("supabase.co");
  } catch {
    optimize = false;
  }

  return (
    <figure key={key} className="article-inline-image">
      {optimize ? (
        <Image
          src={src}
          alt={alt}
          width={1600}
          height={1000}
          sizes="(max-width: 720px) 100vw, 640px"
          loading="lazy"
          style={{ width: "100%", height: "auto" }}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" decoding="async" />
      )}

      {(caption || credit) && (
        <figcaption className="article-inline-image-meta">
          {caption && (
            <span className="article-inline-image-caption">{caption}</span>
          )}
          {credit && (
            <span className="article-inline-image-credit">{credit}</span>
          )}
        </figcaption>
      )}
    </figure>
  );
}

function renderTiptapNode(
  node: TiptapNode,
  index: number,
  ctx: RenderContext
): ReactNode {
  const key = `n${index}`;

  switch (node.type) {
    case "paragraph":
      return <p key={key}>{renderTiptapInline(node.content ?? [], ctx)}</p>;

    case "heading": {
      const level = Math.min(6, Math.max(2, node.attrs?.level ?? 2));
      const Tag = (`h${level}` as "h2" | "h3" | "h4" | "h5" | "h6");

      return (
        <Tag key={key}>
          {renderTiptapInline(node.content ?? [], ctx)}
        </Tag>
      );
    }

    case "blockquote":
      return (
        <blockquote key={key}>
          {(node.content ?? []).map((child, i) =>
            renderTiptapNode(child, i, ctx)
          )}
        </blockquote>
      );

    case "bulletList":
      return (
        <ul key={key}>
          {(node.content ?? []).map((item, i) => renderTiptapNode(item, i, ctx))}
        </ul>
      );

    case "orderedList":
      return (
        <ol key={key}>
          {(node.content ?? []).map((item, i) => renderTiptapNode(item, i, ctx))}
        </ol>
      );

    case "listItem":
      return (
        <li key={key}>
          {(node.content ?? []).map((child, i) => renderTiptapNode(child, i, ctx))}
        </li>
      );

    case "image":
    case "articleImage":
      return renderTiptapFigure(
        (node as { attrs: Record<string, unknown> }).attrs,
        ctx,
        key
      );

    case "horizontalRule":
      return <hr key={key} />;

    case "table":
      return (
        <div key={key} className="article-table-wrap">
          <table className="article-table">
            <tbody>
              {(node.content ?? []).map((child, i) =>
                renderTiptapNode(child, i, ctx)
              )}
            </tbody>
          </table>
        </div>
      );

    case "tableRow":
      return (
        <tr key={key}>
          {(node.content ?? []).map((child, i) => renderTiptapNode(child, i, ctx))}
        </tr>
      );

    case "tableHeader":
      return (
        <th key={key}>
          {(node.content ?? []).map((child, i) => renderTiptapNode(child, i, ctx))}
        </th>
      );

    case "tableCell":
      return (
        <td key={key}>
          {(node.content ?? []).map((child, i) => renderTiptapNode(child, i, ctx))}
        </td>
      );

    case "editorialNote":
      return (
        <aside key={key} className="article-note">
          <p className="article-note-label">Note</p>
          <div className="article-note-body">
            {(node.content ?? []).map((child, i) => renderTiptapNode(child, i, ctx))}
          </div>
        </aside>
      );

    case "sourcesBlock":
      return (
        <section key={key} className="article-sources">
          <h3 className="article-sources-label">Sources</h3>
          <div className="article-sources-body">
            {(node.content ?? []).map((child, i) => renderTiptapNode(child, i, ctx))}
          </div>
        </section>
      );

    case "footnotesBlock":
      return (
        <section key={key} className="article-footnotes" aria-label="Footnotes">
          <h3 className="article-footnotes-label">Notes</h3>
          <ol className="article-footnotes-list">
            {(node.content ?? []).map((note, noteIndex) => {
              const number = noteIndex + 1;
              return (
                <li key={`footnote-${number}`} id={`fn-${number}`}>
                  <span>
                    {renderTiptapInline(
                      "content" in note ? note.content ?? [] : [],
                      ctx
                    )}
                  </span>{" "}
                  <a
                    className="article-footnote-backlink"
                    href={`#fnref-${number}`}
                    aria-label={`Back to footnote reference ${number}`}
                  >
                    ↩
                  </a>
                </li>
              );
            })}
          </ol>
        </section>
      );

    case "hardBreak":
      return <br key={key} />;

    default:
      return null;
  }
}

function renderTiptapDoc(doc: TiptapDoc, ctx: RenderContext): ReactNode[] {
  return doc.content
    .map((node, index) => renderTiptapNode(node, index, ctx))
    .filter(Boolean);
}

/* ------------------------------------------------------------------ */
/* Legacy block rendering (fixed inline parser â€” bold now works)       */
/* ------------------------------------------------------------------ */

function renderLegacyInline(text: string): ReactNode[] {
  return parseInlineSegments(text).map((segment, index) =>
    segment.marks.length > 0
      ? (renderMarkedText(segment.text, segment.marks, `l${index}`) as ReactNode)
      : segment.text
  );
}

function renderLegacyBlock(block: LegacyBlock, index: number): ReactNode {
  const key = `lb${index}`;

  switch (block.type) {
    case "paragraph":
      return <p key={key}>{renderLegacyInline(block.text)}</p>;

    case "heading":
      return <h2 key={key}>{renderLegacyInline(block.text)}</h2>;

    case "quote":
      return <blockquote key={key}>{renderLegacyInline(block.text)}</blockquote>;

    case "list": {
      const items = block.items.map((item, itemIndex) => (
        <li key={`li${itemIndex}`}>{renderLegacyInline(item)}</li>
      ));

      return block.style === "ordered" ? (
        <ol key={key}>{items}</ol>
      ) : (
        <ul key={key}>{items}</ul>
      );
    }

    case "link": {
      const href = getSafeLinkUrl(block.url);

      if (!href) return null;

      const external = /^https?:\/\//i.test(href);

      return (
        <p key={key}>
          <a
            href={href}
            target={external ? "_blank" : undefined}
            rel={external ? "noopener noreferrer" : undefined}
          >
            {block.text}
          </a>
        </p>
      );
    }

    default:
      return null;
  }
}

/**
 * Renders an article's stored content in either format.
 * Legacy image blocks are rendered via their Tiptap conversion so they
 * share the same media-resolution path.
 */
export async function renderArticleContent(
  content: ArticleContent,
  supabase: AppSupabase
): Promise<ReactNode | null> {
  const nodes = await renderArticleNodes(content, supabase);

  return nodes.length > 0 ? nodes : null;
}

function findOpeningParagraphIndex(content: ArticleContent): number {
  if (isLegacyBlocks(content)) {
    return content.findIndex((block) => block.type === "paragraph");
  }

  const doc = ensureTiptapDoc(content);
  const top = doc.content ?? [];

  return top.findIndex((node) => node.type === "paragraph");
}

async function renderArticleNodes(
  content: ArticleContent,
  supabase: AppSupabase
): Promise<ReactNode[]> {
  if (!supabase) return [];

  const mediaMap = await fetchMediaMap(supabase, content);
  const ctx: RenderContext = { supabase, mediaMap };

  if (isLegacyBlocks(content)) {
    const legacyNodes: ReactNode[] = [];

    content.forEach((block, index) => {
      if (block.type === "image") {
        const figure = renderTiptapFigure(
          {
            mediaId: block.mediaId ?? null,
            src: block.url ?? null,
            alt: block.alt ?? null,
            caption: block.caption ?? null,
            credit: block.credit ?? null,
          },
          ctx,
          `lb${index}`
        );

        if (figure) legacyNodes.push(figure);

        return;
      }

      const rendered = renderLegacyBlock(block, index);

      if (rendered !== null) legacyNodes.push(rendered);
    });

    return legacyNodes;
  }

  const doc = ensureTiptapDoc(content);
  return renderTiptapDoc(doc, ctx);
}

/**
 * When the essay opens with a paragraph, split it from the remainder so the
 * opening paragraph can sit beside the author bio without relocating the body.
 */
export async function renderArticleContentSplit(
  content: ArticleContent,
  supabase: AppSupabase
): Promise<{ opening: ReactNode | null; rest: ReactNode | null }> {
  const paraIndex = findOpeningParagraphIndex(content);

  if (paraIndex < 0) {
    const all = await renderArticleContent(content, supabase);
    return { opening: null, rest: all };
  }

  const nodes = await renderArticleNodes(content, supabase);

  if (nodes.length === 0) {
    return { opening: null, rest: null };
  }

  if (paraIndex >= nodes.length) {
    const all = await renderArticleContent(content, supabase);
    return { opening: null, rest: all };
  }

  const opening = nodes[paraIndex];
  const restNodes = [
    ...nodes.slice(0, paraIndex),
    ...nodes.slice(paraIndex + 1),
  ];

  return {
    opening,
    rest: restNodes.length > 0 ? restNodes : null,
  };
}

/** Type re-export for pages that need the text-node shape. */
export type { TiptapTextNode };
