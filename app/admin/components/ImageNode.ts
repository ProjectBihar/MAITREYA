import { Node, mergeAttributes } from "@tiptap/core";

/**
 * Article image node — an atom block carrying journal-specific
 * media metadata (mediaId, caption, credit) alongside src/alt.
 * Rendered as a <figure>; metadata is edited via the image panel
 * in TiptapEditor when the node is selected.
 */

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    articleImage: {
      insertArticleImage: (attrs: {
        mediaId?: string | null;
        src?: string | null;
        alt?: string | null;
        caption?: string | null;
        credit?: string | null;
      }) => ReturnType;
    };
  }
}

export const ArticleImage = Node.create({
  name: "articleImage",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      mediaId: { default: null },
      src: { default: null },
      alt: { default: null },
      caption: { default: null },
      credit: { default: null },
    };
  },

  parseHTML() {
    return [{ tag: 'figure[data-type="article-image"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const { src, alt, caption, credit } = node.attrs as Record<string, string | null>;

    const img = [
      "img",
      mergeAttributes(HTMLAttributes, {
        src: src ?? "",
        alt: alt ?? "",
      }),
    ];

    const metaContent: Array<string | [string, Record<string, unknown>, ...unknown[]]> =
      [];

    if (caption) metaContent.push(["span", {}, caption]);
    if (credit) metaContent.push(["span", {}, credit]);

    const figcaption: [string, Record<string, unknown>, ...unknown[]] = metaContent.length
      ? ["figcaption", { class: "editor-figure-caption" }, ...metaContent]
      : ["figcaption", { class: "editor-figure-caption" }, ""];

    return [
      "figure",
      mergeAttributes({ "data-type": "article-image" }),
      img,
      figcaption,
    ];
  },

  renderText() {
    return "[image]";
  },

  addCommands() {
    return {
      insertArticleImage:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs,
          }),
    };
  },
});
