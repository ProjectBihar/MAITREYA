import { Node, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    editorialNote: {
      insertEditorialNote: () => ReturnType;
    };
  }
}

/**
 * Editorial note — margin note / aside for context without breaking the essay flow.
 */
export const EditorialNote = Node.create({
  name: "editorialNote",
  group: "block",
  content: "paragraph+",
  defining: true,

  parseHTML() {
    return [{ tag: "aside[data-type=\"editorial-note\"]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "aside",
      mergeAttributes(HTMLAttributes, {
        "data-type": "editorial-note",
        class: "article-note",
      }),
      ["p", { class: "article-note-label" }, "Note"],
      ["div", { class: "article-note-body" }, 0],
    ];
  },

  addCommands() {
    return {
      insertEditorialNote:
        () =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            content: [{ type: "paragraph" }],
          }),
    };
  },
});
