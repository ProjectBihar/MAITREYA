/**
 * Content model for MAITREYA articles.
 *
 * Two formats exist in the wild:
 *  1. LEGACY  — array of flat blocks (the pre-Tiptap hand-rolled editor).
 *  2. TIPTAP  — a ProseMirror/Tiptap JSON document ({type:"doc"}).
 *
 * Strategy (DECISIONS.md D-13): both formats are supported forever on read;
 * the editor converts legacy → Tiptap when an article is opened and saves in
 * Tiptap JSON going forward. No database migration required.
 */

export type InlineMarks = Array<
  { type: "bold" } | { type: "italic" } | { type: "link"; attrs: { href: string } }
>;

export type TiptapTextNode = {
  type: "text";
  text: string;
  marks?: InlineMarks;
};

export type TiptapImageAttrs = {
  mediaId?: string | null;
  src?: string | null;
  alt?: string | null;
  caption?: string | null;
  credit?: string | null;
};

export type TiptapNode =
  | {
      type:
        | "paragraph"
        | "blockquote"
        | "bulletList"
        | "orderedList"
        | "listItem"
        | "table"
        | "tableRow"
        | "tableHeader"
        | "tableCell"
        | "editorialNote"
        | "sourcesBlock"
        | "footnotesBlock";
      content?: TiptapNode[];
    }
  | { type: "heading"; attrs: { level: number }; content?: TiptapNode[] }
  | { type: "image" | "articleImage"; attrs: TiptapImageAttrs }
  | { type: "horizontalRule" }
  | { type: "hardBreak" }
  | { type: "footnoteReference"; attrs: { number: number } }
  | TiptapTextNode;

export type TiptapDoc = {
  type: "doc";
  content: TiptapNode[];
};

export type LegacyBlock =
  | { type: "paragraph" | "heading" | "quote"; text: string }
  | { type: "list"; style: "unordered" | "ordered"; items: string[] }
  | { type: "link"; text: string; url: string }
  | {
      type: "image";
      mediaId?: string;
      url?: string;
      alt?: string;
      caption?: string;
      credit?: string;
    };

export type ArticleContent = TiptapDoc | LegacyBlock[] | null | unknown;

export function isTiptapDoc(value: unknown): value is TiptapDoc {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    (value as Record<string, unknown>).type === "doc"
  );
}

export function isLegacyBlocks(value: unknown): value is LegacyBlock[] {
  return Array.isArray(value);
}

/*
 * ---------------------------------------------------------------
 * Inline markdown parsing (**bold**, *italic*, [text](url))
 * Used by legacy→Tiptap conversion AND by the legacy public
 * renderer (fixes the historical bold-in-paragraph bug).
 * ---------------------------------------------------------------
 */

const INLINE_TOKEN =
  /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]*\]\([^)]*\))/g;

export function getSafeLinkUrl(value: string): string | null {
  const url = value.trim();

  if (!url) return null;
  if (url.startsWith("/") || url.startsWith("#")) return url;
  if (/^https?:\/\//i.test(url)) return url;

  return null;
}

export function parseInlineSegments(text: string): Array<{
  text: string;
  marks: InlineMarks;
}> {
  const segments: Array<{ text: string; marks: InlineMarks }> = [];

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  INLINE_TOKEN.lastIndex = 0;

  while ((match = INLINE_TOKEN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index), marks: [] });
    }

    const token = match[0];

    if (token.startsWith("**") && token.endsWith("**")) {
      segments.push({ text: token.slice(2, -2), marks: [{ type: "bold" }] });
    } else if (token.startsWith("*") && token.endsWith("*")) {
      segments.push({ text: token.slice(1, -1), marks: [{ type: "italic" }] });
    } else {
      const linkMatch = token.match(/^\[([^\]]*)\]\(([^)]*)\)$/);

      if (linkMatch) {
        const href = getSafeLinkUrl(linkMatch[2]);

        if (href) {
          segments.push({
            text: linkMatch[1],
            marks: [{ type: "link", attrs: { href } }],
          });
        } else {
          segments.push({ text: token, marks: [] });
        }
      } else {
        segments.push({ text: token, marks: [] });
      }
    }

    lastIndex = INLINE_TOKEN.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), marks: [] });
  }

  return segments;
}

function inlineToTextNodes(text: string): TiptapTextNode[] {
  return parseInlineSegments(text)
    .filter((segment) => segment.text.length > 0)
    .map((segment) => ({
      type: "text" as const,
      text: segment.text,
      ...(segment.marks.length > 0 ? { marks: segment.marks } : {}),
    }));
}

/*
 * ---------------------------------------------------------------
 * Legacy → Tiptap conversion (runs when an article is opened
 * in the editor; saved output is Tiptap JSON from then on).
 * ---------------------------------------------------------------
 */

export function legacyBlockToTiptapNodes(block: LegacyBlock): TiptapNode[] {
  switch (block.type) {
    case "paragraph":
      return [{ type: "paragraph", content: inlineToTextNodes(block.text) }];

    case "heading":
      return [
        { type: "heading", attrs: { level: 2 }, content: inlineToTextNodes(block.text) },
      ];

    case "quote":
      return [
        {
          type: "blockquote",
          content: [{ type: "paragraph", content: inlineToTextNodes(block.text) }],
        },
      ];

    case "list": {
      const items: TiptapNode[] = block.items.map((item) => ({
        type: "listItem",
        content: [{ type: "paragraph", content: inlineToTextNodes(item) }],
      }));

      return [
        block.style === "ordered"
          ? { type: "orderedList", content: items }
          : { type: "bulletList", content: items },
      ];
    }

    case "link": {
      const href = getSafeLinkUrl(block.url);
      const textNode: TiptapTextNode = href
        ? { type: "text", text: block.text, marks: [{ type: "link", attrs: { href } }] }
        : { type: "text", text: block.text };

      return [{ type: "paragraph", content: [textNode] }];
    }

    case "image":
      return [
        {
          type: "image",
          attrs: {
            mediaId: block.mediaId ?? null,
            src: block.url ?? null,
            alt: block.alt ?? null,
            caption: block.caption ?? null,
            credit: block.credit ?? null,
          },
        },
      ];

    default:
      return [];
  }
}

export function legacyToTiptapDoc(blocks: LegacyBlock[]): TiptapDoc {
  return {
    type: "doc",
    content: blocks.flatMap(legacyBlockToTiptapNodes),
  };
}

/** Accepts either storage format and always yields a Tiptap document. */
export function ensureTiptapDoc(content: ArticleContent): TiptapDoc {
  if (isTiptapDoc(content)) return content;
  if (isLegacyBlocks(content)) return legacyToTiptapDoc(content);

  return { type: "doc", content: [{ type: "paragraph" }] };
}

/*
 * ---------------------------------------------------------------
 * Media resolution + stats helpers
 * ---------------------------------------------------------------
 */

function collectFromTiptap(doc: TiptapDoc, into: Set<string>): void {
  const visit = (node: TiptapNode): void => {
    if (node.type === "image" || node.type === "articleImage") {
      if (node.attrs.mediaId) into.add(node.attrs.mediaId);
      return;
    }

    if ("content" in node && node.content) {
      node.content.forEach(visit);
    }
  };

  doc.content.forEach(visit);
}

function collectFromLegacy(blocks: LegacyBlock[], into: Set<string>): void {
  blocks.forEach((block) => {
    if (block.type === "image" && block.mediaId) {
      into.add(block.mediaId);
    }
  });
}

export function collectMediaIds(content: ArticleContent): string[] {
  const ids = new Set<string>();

  if (isTiptapDoc(content)) collectFromTiptap(content, ids);
  else if (isLegacyBlocks(content)) collectFromLegacy(content, ids);

  return Array.from(ids);
}

function docPlainText(doc: TiptapDoc): string {
  let out = "";

  const visit = (node: TiptapNode): void => {
    if (node.type === "text") {
      out += `${node.text} `;
      return;
    }

    if ("content" in node && node.content) {
      node.content.forEach(visit);
    }
  };

  doc.content.forEach(visit);

  return out;
}

export function wordCount(content: ArticleContent): number {
  const text = docPlainText(ensureTiptapDoc(content));
  const matches = text.match(/\S+/g);

  return matches ? matches.length : 0;
}

/** Reading-time standard used across serious publications (~220 wpm). */
export function readingTimeMinutes(content: ArticleContent): number {
  return Math.max(1, Math.ceil(wordCount(content) / 220));
}
