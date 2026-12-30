"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Editor as TiptapCoreEditor } from "@tiptap/core";
import { BubbleMenu, EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";
import { NodeSelection } from "@tiptap/pm/state";
import { createClient } from "../../../lib/supabase/client";
import { uploadArticleImage } from "../../../lib/supabase/upload";
import { isAllowedImageUpload } from "../../../lib/media-safety";
import { ensureTiptapDoc } from "../../../lib/content-model";
import { ArticleImage } from "./ImageNode";
import { EditorialNote } from "./EditorialNote";
import { SourcesBlock } from "./SourcesBlock";
import { FootnoteReference } from "./FootnoteReference";
import { FootnotesBlock } from "./FootnotesBlock";
import { toast } from "./Toasts";

type SlashItem = {
  id: string;
  label: string;
  hint: string;
  run: (editor: TiptapCoreEditor) => void;
  needsFile?: boolean;
};

function nextFootnoteNumber(editor: TiptapCoreEditor): number {
  let highest = 0;

  editor.state.doc.descendants((node) => {
    if (node.type.name === "footnoteReference") {
      highest = Math.max(highest, Number(node.attrs.number) || 0);
    }
  });

  return highest + 1;
}

const SLASH_ITEMS: SlashItem[] = [
  {
    id: "h2",
    label: "Heading",
    hint: "Section heading",
    run: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    id: "h3",
    label: "Subheading",
    hint: "Smaller heading",
    run: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    id: "ul",
    label: "Bulleted list",
    hint: "Unordered list",
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    id: "ol",
    label: "Numbered list",
    hint: "Ordered list",
    run: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    id: "quote",
    label: "Pull quote",
    hint: "Block quotation",
    run: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    id: "note",
    label: "Editor's note",
    hint: "Margin note or aside",
    run: (editor) => editor.chain().focus().insertEditorialNote().run(),
  },
  {
    id: "table",
    label: "Table",
    hint: "Three-column data table",
    run: (editor) =>
      editor
        .chain()
        .focus()
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run(),
  },
  {
    id: "footnote-reference",
    label: "Footnote marker",
    hint: "Linked reference in the text",
    run: (editor) =>
      editor
        .chain()
        .focus()
        .insertFootnoteReference(nextFootnoteNumber(editor))
        .run(),
  },
  {
    id: "footnotes",
    label: "Footnotes",
    hint: "Numbered endnotes block",
    run: (editor) => editor.chain().focus().insertFootnotesBlock().run(),
  },
  {
    id: "sources",
    label: "Sources",
    hint: "References block",
    run: (editor) => editor.chain().focus().insertSourcesBlock().run(),
  },
  {
    id: "hr",
    label: "Divider",
    hint: "Horizontal rule",
    run: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
  {
    id: "image",
    label: "Image",
    hint: "Upload from your device",
    run: () => {},
    needsFile: true,
  },
];

type ImagePanelState = {
  pos: number;
  attrs: {
    mediaId: string | null;
    src: string | null;
    alt: string | null;
    caption: string | null;
    credit: string | null;
  };
};

export default function TiptapEditor({
  initialDoc,
  onChange,
  editable = true,
  onReady,
  lang = "en",
  placeholder,
}: {
  initialDoc?: unknown;
  onChange: (json: unknown) => void;
  editable?: boolean;
  onReady?: (editor: TiptapCoreEditor) => void;
  lang?: string;
  placeholder?: string;
}) {
  const supabase = createClient();
  const [isReady, setIsReady] = useState(false);

  const [slash, setSlash] = useState<{
    open: boolean;
    x: number;
    y: number;
    query: string;
    from: number;
  } | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const slashRef = useRef(slash);
  slashRef.current = slash;

  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;

  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  const [imagePanel, setImagePanel] = useState<ImagePanelState | null>(null);

  const inlineFileRef = useRef<HTMLInputElement>(null);
  const replaceFileRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const editor = useEditor({
    immediatelyRender: false,
    editable,
    extensions: [
      StarterKit.configure({
        /*
         * Levels 1–3 are permitted so the native "# " markdown rule
         * (which targets H1) succeeds instead of silently no-op'ing.
         * H1 inside an article body is displayed as H2 by the public
         * renderer (lib/render-content.tsx clamps to >= 2).
         */
        heading: { levels: [1, 2, 3] },
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
      }),
      Placeholder.configure({
        placeholder:
          placeholder ??
          "Write the essay… Type \"/\" for headings, quotes, lists and images.",
      }),
      CharacterCount,
      Table.configure({
        resizable: false,
        HTMLAttributes: { class: "article-table" },
      }),
      TableRow,
      TableHeader,
      TableCell,
      ArticleImage,
      EditorialNote,
      SourcesBlock,
      FootnoteReference,
      FootnotesBlock,
    ],
    content:
      initialDoc !== undefined
        ? (ensureTiptapDoc(initialDoc as Record<string, unknown>) as Record<string, unknown>)
        : undefined,
    editorProps: {
      attributes: {
        class: "pj-prose",
        spellcheck: "true",
        lang,
      },
      transformPastedHTML(html) {
        return html
          .replace(/<h1(\b[^>]*)>/gi, "<h2$1>")
          .replace(/<\/h1>/gi, "</h2>")
          .replace(/\s(?:style|class|dir)="[^"]*"/gi, "")
          .replace(/\s(?:style|class|dir)='[^']*'/gi, "");
      },
      handleKeyDown(_view, event) {
        const current = slashRef.current;

        if (!current?.open) return false;

        const items = SLASH_ITEMS.filter((item) =>
          item.label.toLowerCase().includes(current.query.toLowerCase())
        );

        if (event.key === "ArrowDown") {
          event.preventDefault();
          setActiveIndex((i) => (i + 1) % Math.max(1, items.length));
          return true;
        }

        if (event.key === "ArrowUp") {
          event.preventDefault();
          setActiveIndex(
            (i) => (i - 1 + Math.max(1, items.length)) % Math.max(1, items.length)
          );
          return true;
        }

        if (event.key === "Enter") {
          event.preventDefault();
          const item = items[activeIndexRef.current] ?? items[0];

          if (item) {
            applySlashItem(item);
          }

          return true;
        }

        if (event.key === "Escape") {
          setSlash(null);
          return true;
        }

        return false;
      },
    },
    onUpdate({ editor }) {
      onChangeRef.current(editor.getJSON());
    },
  });

  const applySlashItem = useCallback(
    (item: SlashItem) => {
      const current = slashRef.current;

      if (!current || !editor) return;

      setSlash(null);

      const cursor = editor.state.selection.from;

      editor
        .chain()
        .focus()
        .deleteRange({ from: current.from, to: cursor })
        .run();

      if (item.needsFile) {
        inlineFileRef.current?.click();
        return;
      }

      const beforeRun = JSON.stringify(editor.getJSON());
      item.run(editor);

      if (JSON.stringify(editor.getJSON()) === beforeRun) {
        const inList =
          editor.isActive("listItem") ||
          editor.isActive("bulletList") ||
          editor.isActive("orderedList");

        if (inList) {
          editor.chain().focus().liftListItem("listItem").run();
          item.run(editor);
        }
      }
    },
    [editor]
  );

  /*
   * Slash-menu detection + image-panel visibility,
   * driven by every editor transaction.
   */
  useEffect(() => {
    if (!editor) return;

    const sync = () => {
      const { state } = editor;
      const { $from, empty } = state.selection;

      /* Image panel */
      const sel = state.selection;

      if (sel instanceof NodeSelection && sel.node.type.name === "articleImage") {
        const attrs = sel.node.attrs as ImagePanelState["attrs"];

        setImagePanel({
          pos: sel.from,
          attrs: {
            mediaId: attrs.mediaId ?? null,
            src: attrs.src ?? null,
            alt: attrs.alt ?? null,
            caption: attrs.caption ?? null,
            credit: attrs.credit ?? null,
          },
        });
      } else {
        setImagePanel(null);
      }

      /* Slash menu */
      if (!empty) {
        setSlash(null);
        return;
      }

      const parent = $from.parent;

      if (parent.type.name !== "paragraph") {
        setSlash(null);
        return;
      }

      const textBefore = parent.textBetween(
        Math.max(0, $from.parentOffset - 30),
        $from.parentOffset,
        "\uFFFC",
        "\uFFFC"
      );

      const match = /(?:^|\s)\/([a-zA-Z]*)$/.exec(textBefore);

      if (!match) {
        setSlash(null);
        return;
      }

      const coords = editor.view.coordsAtPos($from.pos);

      setSlash({
        open: true,
        x: coords.left,
        y: coords.bottom + 6,
        query: match[1],
        from: $from.pos - match[0].length - (textBefore.endsWith(`/${match[1]}`) ? 1 : 1),
      });
      setActiveIndex(0);
    };

    editor.on("transaction", sync);
    editor.on("selectionUpdate", sync);

    return () => {
      editor.off("transaction", sync);
      editor.off("selectionUpdate", sync);
    };
  }, [editor]);

  useEffect(() => {
    if (editor) {
      setIsReady(true);
      onReady?.(editor);
    }
  }, [editor, onReady]);

  async function handleInlineFile(
    event: React.ChangeEvent<HTMLInputElement>,
    mode: "insert" | "replace"
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file || !editor) return;

    if (!file.type.startsWith("image/")) {
      toast("Please choose an image file.", "error");
      return;
    }

    if (!isAllowedImageUpload(file)) {
      toast("Use a JPG, PNG, WebP or GIF image.", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast("Images must be smaller than 5 MB.", "error");
      return;
    }

    try {
      toast("Uploading image…");
      const uploaded = await uploadArticleImage(supabase, file, "inline", {
        alt: file.name.replace(/\.[^.]+$/, ""),
      });

      if (mode === "replace" && imagePanel) {
        editor
          .chain()
          .focus()
          .updateAttributes("articleImage", {
            mediaId: uploaded.id,
            src: uploaded.publicUrl,
          })
          .run();
      } else {
        editor
          .chain()
          .focus()
          .insertArticleImage({
            mediaId: uploaded.id,
            src: uploaded.publicUrl,
          })
          .run();
      }

      toast("Image inserted.", "success");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Upload failed.", "error");
    }
  }

  function applyLink() {
    if (!editor) return;

    const url = linkUrl.trim();

    if (!url) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const safe =
        url.startsWith("/") ||
        url.startsWith("#") ||
        /^https?:\/\//i.test(url)
          ? url
          : `https://${url}`;

      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: safe })
        .run();
    }

    setLinkPopoverOpen(false);
  }

  const visibleItems = slash
    ? SLASH_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(slash.query.toLowerCase())
      )
    : [];

  if (!editor || !isReady) {
    return (
      <div className="pj-editor-shell">
        <div className="pj-editor-loading">Loading editor…</div>
      </div>
    );
  }

  const words = editor.storage.characterCount.words() as number;

  return (
    <div className="pj-editor-shell">
      {/* Inline image upload (hidden input) */}
      <input
        ref={inlineFileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        onChange={(event) => void handleInlineFile(event, "insert")}
      />

      <input
        ref={replaceFileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        onChange={(event) => void handleInlineFile(event, "replace")}
      />

      {/* ----------------------------------------------------
          BUBBLE MENU (text selection toolbar)
          ---------------------------------------------------- */}

      <BubbleMenu
        editor={editor}
        shouldShow={({ editor: e, state }) =>
          !state.selection.empty &&
          !e.isActive("articleImage") &&
          e.isEditable
        }
      >
        <div className="pj-bubble">
          <button
            type="button"
            className={editor.isActive("bold") ? "on" : ""}
            onClick={() => editor.chain().focus().toggleBold().run()}
            title="Bold (⌘B)"
          >
            B
          </button>

          <button
            type="button"
            className={editor.isActive("italic") ? "on" : ""}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            title="Italic (⌘I)"
          >
            <em>I</em>
          </button>

          <button
            type="button"
            className={editor.isActive("heading", { level: 2 }) ? "on" : ""}
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 2 }).run()
            }
            title="Heading"
          >
            H
          </button>

          <button
            type="button"
            className={editor.isActive("blockquote") ? "on" : ""}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            title="Quote"
          >
            ❝
          </button>

          <button
            type="button"
            className={
              editor.isActive("link") || linkPopoverOpen ? "on" : ""
            }
            onClick={() => {
              const existing =
                (editor.getAttributes("link").href as string) ?? "";
              setLinkUrl(existing);
              setLinkPopoverOpen(true);
            }}
            title="Link (⌘K)"
          >
            ⛓
          </button>

          {linkPopoverOpen && (
            <span className="pj-bubble-linkpop" onClick={(e) => e.stopPropagation()}>
              <input
                autoFocus
                value={linkUrl}
                placeholder="https://…"
                onChange={(event) => setLinkUrl(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    applyLink();
                  }
                  if (event.key === "Escape") setLinkPopoverOpen(false);
                }}
              />
              <button type="button" onClick={applyLink}>
                Apply
              </button>
              <button
                type="button"
                title="Remove link"
                onClick={() => {
                  editor.chain().focus().extendMarkRange("link").unsetLink().run();
                  setLinkPopoverOpen(false);
                }}
              >
                ✕
              </button>
            </span>
          )}
        </div>
      </BubbleMenu>

      {/* ----------------------------------------------------
          SLASH MENU
          ---------------------------------------------------- */}

      {slash?.open && visibleItems.length > 0 && (
        <div
          className="pj-slashmenu"
          style={{ left: slash.x, top: slash.y }}
          role="listbox"
        >
          {visibleItems.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              className={index === activeIndex ? "active" : ""}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => applySlashItem(item)}
            >
              <strong>{item.label}</strong>
              <small>{item.hint}</small>
            </button>
          ))}
        </div>
      )}

      {/* ----------------------------------------------------
          IMAGE PROPERTIES PANEL
          ---------------------------------------------------- */}

      {imagePanel && (
        <div className="pj-image-panel">
          <div className="pj-image-panel-head">
            <span>Image</span>

            <button
              type="button"
              onClick={() => replaceFileRef.current?.click()}
            >
              Replace
            </button>

            <button
              type="button"
              className="danger"
              onClick={() => {
                editor.chain().focus().deleteSelection().run();
                setImagePanel(null);
              }}
            >
              Remove
            </button>
          </div>

          {(["alt", "caption", "credit"] as const).map((field) => (
            <label key={field}>
              <span>
                {field === "alt"
                  ? "Alt text (required for accessibility)"
                  : field === "caption"
                    ? "Caption"
                    : "Credit"}
              </span>

              <input
                value={imagePanel.attrs[field] ?? ""}
                placeholder={
                  field === "alt"
                    ? "Describe this image"
                    : field === "caption"
                      ? "Optional caption"
                      : "Photographer / source"
                }
                onChange={(event) => {
                  const value = event.target.value;

                  setImagePanel((current) =>
                    current
                      ? { ...current, attrs: { ...current.attrs, [field]: value } }
                      : current
                  );

                  editor.commands.updateAttributes(
                    "articleImage",
                    { [field]: value }
                  );
                }}
              />
            </label>
          ))}
        </div>
      )}

      {/* ----------------------------------------------------
          SURFACE
          ---------------------------------------------------- */}

      <EditorContent editor={editor} className="pj-editor-surface" />

      <div className="pj-editor-statusbar">
        <span>{words.toLocaleString()} words</span>
        <span>·</span>
        <span>{Math.max(1, Math.ceil(words / 220))} min read</span>
        <span className="grow" />
        <span className="hint">Type “/” anywhere for commands</span>
      </div>
    </div>
  );
}
