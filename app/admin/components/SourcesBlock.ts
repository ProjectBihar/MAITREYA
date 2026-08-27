import { Node, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    sourcesBlock: {
      insertSourcesBlock: () => ReturnType;
    };
  }
}

/**
 * Sources block — references and citations at the end of an essay.
 */
export const SourcesBlock = Node.create({
  name: "sourcesBlock",
  group: "block",
  content: "paragraph+",
  defining: true,

  parseHTML() {
    return [{ tag: "section[data-type=\"sources\"]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "section",
      mergeAttributes(HTMLAttributes, {
        "data-type": "sources",
        class: "article-sources",
      }),
      ["h3", { class: "article-sources-label" }, "Sources"],
      ["div", { class: "article-sources-body" }, 0],
    ];
  },

  addCommands() {
    return {
      insertSourcesBlock:
        () =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            content: [{ type: "paragraph" }],
          }),
    };
  },
});
