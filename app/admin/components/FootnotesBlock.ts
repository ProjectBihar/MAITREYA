import { Node, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    footnotesBlock: {
      insertFootnotesBlock: () => ReturnType;
    };
  }
}

/**
 * Optional endnotes. Each paragraph is one numbered note; editors add the
 * matching inline markers with the “Footnote marker” slash command.
 */
export const FootnotesBlock = Node.create({
  name: "footnotesBlock",
  group: "block",
  content: "paragraph+",
  defining: true,

  parseHTML() {
    return [{ tag: 'section[data-type="footnotes"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "section",
      mergeAttributes(HTMLAttributes, {
        "data-type": "footnotes",
        class: "article-footnotes",
      }),
      ["h3", { class: "article-footnotes-label" }, "Notes"],
      ["div", { class: "article-footnotes-editor" }, 0],
    ];
  },

  addCommands() {
    return {
      insertFootnotesBlock:
        () =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            content: [{ type: "paragraph" }],
          }),
    };
  },
});
