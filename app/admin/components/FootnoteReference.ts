import { Node, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    footnoteReference: {
      insertFootnoteReference: (number: number) => ReturnType;
    };
  }
}

/** Inline, linked marker paired with a numbered item in FootnotesBlock. */
export const FootnoteReference = Node.create({
  name: "footnoteReference",
  group: "inline",
  inline: true,
  atom: true,
  selectable: false,

  addAttributes() {
    return {
      number: {
        default: 1,
        parseHTML: (element) =>
          Number(element.getAttribute("data-number")) || 1,
      },
    };
  },

  parseHTML() {
    return [{ tag: 'sup[data-type="footnote-reference"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const number = Math.max(1, Number(node.attrs.number) || 1);
    return [
      "sup",
      mergeAttributes(HTMLAttributes, {
        "data-type": "footnote-reference",
        "data-number": String(number),
        id: `fnref-${number}`,
        class: "article-footnote-reference",
      }),
      [
        "a",
        {
          href: `#fn-${number}`,
          "aria-label": `Footnote ${number}`,
        },
        String(number),
      ],
    ];
  },

  addCommands() {
    return {
      insertFootnoteReference:
        (number) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { number: Math.max(1, Math.floor(number)) },
          }),
    };
  },
});
