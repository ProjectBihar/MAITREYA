"use client";

import { notFound } from "next/navigation";
import { useCallback, useState } from "react";
import type { Editor as TiptapCoreEditor } from "@tiptap/core";
import ArticleForm from "../admin/components/ArticleForm";
import ToastHost from "../admin/components/Toasts";
import { toast } from "../admin/components/Toasts";

/**
 * DEV-ONLY harness for headless editor testing (scripts/e2e-editor.mjs).
 * Returns 404 in production builds — never reachable once deployed.
 */

const SAMPLE_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='640' height='360'><rect width='100%' height='100%' fill='%23e6f3f8'/><text x='50%' y='50%' text-anchor='middle' font-family='Arial' font-size='28' fill='%23575757'>Sample photograph</text></svg>`
  );

export default function EditorHarnessPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <Harness />;
}

function Harness() {
  const [editor, setEditor] = useState<TiptapCoreEditor | null>(null);
  const [docJson, setDocJson] = useState("null");

  const onReady = useCallback((instance: TiptapCoreEditor) => {
    setEditor(instance);

    const sync = () => setDocJson(JSON.stringify(instance.getJSON()));
    sync();
    instance.on("update", sync);
  }, []);

  function insertSampleImage() {
    if (!editor) return;

    editor
      .chain()
      .focus()
      .insertArticleImage({
        mediaId: null,
        src: SAMPLE_IMAGE,
        alt: "A sample photograph used by the automated test",
      })
      .run();

    toast("Sample image inserted.", "success");
  }

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "32px 20px" }}>
      <ToastHost />

      <p id="harness-ready-marker" style={{ display: "none" }} data-editor={editor ? "ok" : "loading"} />

      <pre
        id="harness-doc-json"
        data-testid="pj-doc-json"
        style={{ display: "none" }}
      >
        {docJson}
      </pre>

      <header style={{ marginBottom: 18 }}>
        <h1 style={{ font: "600 24px/1.2 Georgia, serif" }}>
          Editor harness (dev only)
        </h1>
      </header>

      <div style={{ marginBottom: 12 }}>
        <button
          type="button"
          id="insert-sample-image"
          onClick={insertSampleImage}
          disabled={!editor}
          style={{
            border: "1px solid #999",
            background: "#fff",
            borderRadius: 6,
            padding: "8px 12px",
            cursor: editor ? "pointer" : "wait",
          }}
        >
          Insert sample image node
        </button>
      </div>

      <ArticleForm
        mode="new"
        authors={[{ id: "a1", name: "Test Author" }]}
        categories={[{ id: "c1", name: "Testing" }]}
        onEditorReady={onReady}
      />
    </main>
  );
}
