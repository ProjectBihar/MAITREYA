"use client";

import Link from "next/link";
import type { Editor as TiptapEditorInstance } from "@tiptap/core";
import {
  useArticleForm,
  type ExistingArticle,
  type Option,
} from "./useArticleForm";
import TiptapEditor from "./TiptapEditor";

export default function ArticleForm({
  mode,
  authors,
  categories,
  article,
  onEditorReady,
}: {
  mode: "new" | "edit";
  authors: Option[];
  categories: Option[];
  article?: ExistingArticle;
  onEditorReady?: (editor: TiptapEditorInstance) => void;
}) {
  const form = useArticleForm(mode, authors, categories, article);

  return (
    <form
      className="pj-article-form"
      onSubmit={(event) => {
        event.preventDefault();
        void form.persist("draft");
      }}
    >
      <input
        className="pj-input pj-title-input"
        value={form.title}
        onChange={(event) => form.updateTitle(event.target.value)}
        placeholder="Headline"
        aria-label="Headline"
      />

      <textarea
        className="pj-input pj-subtitle-input"
        value={form.subtitle}
        rows={2}
        onChange={(event) => {
          form.setSubtitle(event.target.value);
        }}
        placeholder="Standfirst — one or two sentences beneath the headline."
        aria-label="Standfirst"
      />

      <div className="pj-meta-grid">
        <label>
          <span>Author</span>

          <select
            value={form.authorId}
            onChange={(event) => form.setAuthorId(event.target.value)}
          >
            {authors.map((author) => (
              <option key={author.id} value={author.id}>
                {author.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Section</span>

          <select
            value={form.categoryId}
            onChange={(event) => form.setCategoryId(event.target.value)}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>URL slug</span>

          <input
            className="mono"
            value={form.slug}
            onChange={(event) => form.updateSlug(event.target.value)}
            placeholder="article-slug"
          />
        </label>

        <label>
          <span>Editorial order (1 = lead)</span>

          <input
            type="number"
            min={0}
            step={1}
            value={form.editorialOrder}
            disabled={!form.featured}
            onChange={(event) => {
              const value = Number(event.target.value);

              form.setEditorialOrder(
                Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0
              );
            }}
          />
        </label>
      </div>

      <label className="pj-checkbox-row">
        <input
          type="checkbox"
          checked={form.featured}
          onChange={(event) => form.setFeatured(event.target.checked)}
        />

        <span>
          Feature this article on the homepage when published.
          {form.featured && " Position follows the editorial order."}
        </span>
      </label>

      {/* ---------------------------------------------------------
          COVER IMAGE
          --------------------------------------------------------- */}

      <section className="pj-cover-block">
        {form.coverPreview ? (
          <div className="pj-cover-preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={form.coverPreview} alt="Cover preview" />

            <button
              type="button"
              onClick={form.removeCover}
              disabled={Boolean(form.busy)}
            >
              Remove cover
            </button>
          </div>
        ) : (
          <label className="pj-cover-dropzone">
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={form.handleCoverChange}
              disabled={Boolean(form.busy)}
            />

            <strong>Add a cover image</strong>
            <small>JPG, PNG or WebP · up to 5 MB · optional</small>
          </label>
        )}
      </section>

      {/* ---------------------------------------------------------
          BODY EDITOR
          --------------------------------------------------------- */}

      <TiptapEditor
        initialDoc={
          mode === "edit" && article ? article.content : undefined
        }
        onChange={form.setDoc}
        onReady={onEditorReady}
      />

      {/* ---------------------------------------------------------
          ACTION BAR
          --------------------------------------------------------- */}

      <div className="pj-actionbar">
        <span
          className={`pj-save-pill ${
            form.statusLabel === "Saved" ? "ok" : ""
          }`}
          role="status"
        >
          {form.statusLabel}
        </span>

        <button
          type="submit"
          className="btn-secondary"
          disabled={Boolean(form.busy)}
        >
          {form.busy === "saving" ? "Saving…" : "Save draft"}
        </button>

        <button
          type="button"
          className="btn-primary"
          disabled={Boolean(form.busy)}
          onClick={() => void form.persist("published")}
        >
          {form.busy === "publishing" ? "Publishing…" : "Publish"}
        </button>

        {mode === "edit" && article && (
          <>
            <Link
              href={`/admin/preview/${article.id}`}
              target="_blank"
              className="btn-ghost"
            >
              Preview ↗
            </Link>

            {article.status === "published" && (
              <Link
                href={`/journal/${article.slug}`}
                target="_blank"
                className="btn-ghost"
              >
                View live ↗
              </Link>
            )}
          </>
        )}

        <span className="grow" />

        <span className="pj-stats">
          {form.stats.words.toLocaleString()} words ·{" "}
          {form.stats.minutes} min read
        </span>
      </div>
    </form>
  );
}
