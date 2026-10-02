"use client";

import Link from "next/link";
import { useState } from "react";
import type { Editor as TiptapEditorInstance } from "@tiptap/core";
import { formatArticleLabel } from "../../../lib/article-format";
import {
  useArticleForm,
  type ExistingArticle,
  type Option,
} from "./useArticleForm";
import TiptapEditor from "./TiptapEditor";
import RevisionsPanel from "./RevisionsPanel";
import SocialCardSection from "./SocialCardSection";

export default function ArticleForm({
  mode,
  authors: initialAuthors,
  categories: initialCategories,
  article,
  onEditorReady,
}: {
  mode: "new" | "edit";
  authors: Option[];
  categories: Option[];
  article?: ExistingArticle;
  onEditorReady?: (editor: TiptapEditorInstance) => void;
}) {
  const form = useArticleForm(mode, initialAuthors, initialCategories, article);

  const [authors, setAuthors] = useState(initialAuthors);
  const [categories, setCategories] = useState(initialCategories);

  const [newAuthorName, setNewAuthorName] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showAuthorInput, setShowAuthorInput] = useState(false);
  const [showCategoryInput, setShowCategoryInput] = useState(false);
  const [publishingDetailsOpen, setPublishingDetailsOpen] = useState(
    Boolean(article?.publish_at || article?.corrected_note)
  );

  /*
   * Scheduled publishing (D-22): a future publish_at turns Publish
   * into Schedule — the row stays a draft until the due time.
   */
  const scheduleLabel =
    form.publishAt &&
    !Number.isNaN(new Date(form.publishAt).getTime()) &&
    new Date(form.publishAt).getTime() > Date.now() &&
    !form.isPublished
      ? "Schedule"
      : "Publish";

  /*
   * The real card is only offered when the one on screen is the one on file:
   * while there are unsaved edits the article page still advertises the
   * previous URL, and a draft has no card at all. A link that would show
   * something else is worse than no link.
   */
  const socialCardLiveHref =
    mode === "edit" && article && form.isPublished && !form.isDirty
      ? `/api/og/${form.slug}`
      : null;

  async function handleCreateAuthor() {
    if (!newAuthorName.trim()) return;
    const created = await form.createAuthor(newAuthorName);
    if (created) {
      setAuthors((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      form.setAuthorId(created.id);
      setNewAuthorName("");
      setShowAuthorInput(false);
    }
  }

  async function handleCreateCategory() {
    if (!newCategoryName.trim()) return;
    const created = await form.createCategory(newCategoryName);
    if (created) {
      setCategories((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      form.setCategoryId(created.id);
      setNewCategoryName("");
      setShowCategoryInput(false);
    }
  }

  return (
    <form
      className="pj-article-form"
      onSubmit={(event) => {
        event.preventDefault();
        void form.persistPreservingStatus();
      }}
    >
      <div className="pj-writing-grid">
        <div className="pj-manuscript-head">
          <p className="admin-eyebrow">MANUSCRIPT</p>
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

        </div>
        <aside className="pj-writing-aside" aria-label="Article settings">
          <section className="pj-side-section">
            <p className="admin-eyebrow">STORY DETAILS</p>
      <div className="pj-meta-grid">
        <div className="pj-field">
          <label className="pj-field-name" htmlFor="article-author">Author</label>

          <div className="pj-field-row">
            <select
              id="article-author"
              value={form.authorId}
              onChange={(event) => form.setAuthorId(event.target.value)}
            >
              {authors.map((author) => (
                <option key={author.id} value={author.id}>
                  {author.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="pj-mini-btn"
              onClick={() => setShowAuthorInput(!showAuthorInput)}
              title="Add new author"
              aria-expanded={showAuthorInput}
            >
              + New
            </button>
          </div>

          {showAuthorInput && (
            <div className="pj-field-row">
              <input
                value={newAuthorName}
                onChange={(event) => setNewAuthorName(event.target.value)}
                placeholder="Author name"
                aria-label="New author name"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleCreateAuthor();
                  }
                  if (event.key === "Escape") setShowAuthorInput(false);
                }}
                autoFocus
              />
              <button type="button" className="pj-mini-btn" onClick={handleCreateAuthor}>
                Add
              </button>
            </div>
          )}
        </div>

        <div className="pj-field">
          <label className="pj-field-name" htmlFor="article-section">Section</label>

          <div className="pj-field-row">
            <select
              id="article-section"
              value={form.categoryId}
              onChange={(event) => form.setCategoryId(event.target.value)}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="pj-mini-btn"
              onClick={() => setShowCategoryInput(!showCategoryInput)}
              title="Add new section"
              aria-expanded={showCategoryInput}
            >
              + New
            </button>
          </div>

          {showCategoryInput && (
            <div className="pj-field-row">
              <input
                value={newCategoryName}
                onChange={(event) => setNewCategoryName(event.target.value)}
                placeholder="Section name"
                aria-label="New section name"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleCreateCategory();
                  }
                  if (event.key === "Escape") setShowCategoryInput(false);
                }}
                autoFocus
              />
              <button type="button" className="pj-mini-btn" onClick={handleCreateCategory}>
                Add
              </button>
            </div>
          )}
        </div>

        <div className="pj-field">
          <label className="pj-field-name" htmlFor="article-format">Format</label>
          <select
            id="article-format"
            value={form.format}
            onChange={(event) => form.setFormat(event.target.value)}
            aria-label="Article format"
          >
            {form.formatOptions.map((value) => (
              <option key={value} value={value}>
                {formatArticleLabel(value)}
              </option>
            ))}
          </select>
        </div>
      </div>

          </section>
          <section className="pj-side-section">
            <p className="admin-eyebrow">COVER ART</p>
      <section className="pj-cover-block">
        {form.coverPreview ? (
          <div className="pj-cover-preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={form.coverPreview} alt="Cover preview" />

            <div className="pj-cover-meta-fields">
              <label className="pj-cover-field">
                <span>Alt text</span>
                <input
                  type="text"
                  value={form.coverAlt}
                  onChange={(e) => form.setCoverAlt(e.target.value)}
                  placeholder="Describe the image for accessibility"
                />
              </label>

              <label className="pj-cover-field">
                <span>Caption</span>
                <input
                  type="text"
                  value={form.coverCaption}
                  onChange={(e) => form.setCoverCaption(e.target.value)}
                  placeholder="Optional context shown beneath the image"
                />
              </label>

              <label className="pj-cover-field">
                <span>Credit / Source</span>
                <input
                  type="text"
                  value={form.coverCredit}
                  onChange={(e) => form.setCoverCredit(e.target.value)}
                  placeholder="Photographer or source"
                />
              </label>
            </div>

            <button
              type="button"
              className="btn-ghost danger-text"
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
              accept="image/jpeg,image/png,image/webp,image/gif"
              hidden
              onChange={form.handleCoverChange}
              disabled={Boolean(form.busy)}
            />

            <strong>Add a cover image</strong>
            <small>JPG, PNG or WebP · up to 5 MB · optional</small>
          </label>
        )}
      </section>

          </section>

          <SocialCardSection
            form={form}
            categories={categories}
            liveHref={socialCardLiveHref}
          />

          <section className="pj-side-section pj-side-publishing">
      <details
        className="pj-publishing-details"
        open={publishingDetailsOpen}
        onToggle={(event) => setPublishingDetailsOpen(event.currentTarget.open)}
      >
        <summary>Publishing details <span>URL, SEO and schedule</span></summary>
        <div className="pj-publishing-details-body">
          <p className="pj-field-hint">
            The newest published article leads automatically; the remaining stories
            appear newest-first. Curate <Link href="/admin/homepage">Editor’s Picks</Link> separately.
          </p>
          <label className="pj-field">
            <span className="pj-field-name">Search description</span>
            <textarea
              className="pj-input pj-meta-desc-input"
              value={form.metaDescription}
              rows={2}
              onChange={(event) => form.setMetaDescription(event.target.value)}
              placeholder="Optional description for search results"
            />
          </label>

          {mode === "edit" && form.isPublished && (
            <label className="pj-field">
              <span className="pj-field-name">Correction note</span>
              <textarea
                className="pj-input pj-correction-input"
                value={form.correctedNote}
                rows={2}
                onChange={(event) => form.setCorrectedNote(event.target.value)}
                placeholder="Shown on the live article when saved"
              />
            </label>
          )}

          <div className="pj-meta-grid">

        <label>
          <span>URL slug</span>

          <input
            className="mono"
            value={form.slug}
            onChange={(event) => form.updateSlug(event.target.value)}
            placeholder="article-slug"
          />
          {mode === "edit" && form.isPublished && form.slug !== article?.slug && (
            <small className="pj-field-hint" role="status">
              Changing a live URL can break existing links. The new address takes effect on save.
            </small>
          )}
        </label>

        <div className="pj-field">
          <label className="pj-field-name" htmlFor="article-schedule">
            Schedule publication (optional)
          </label>

          <input
            id="article-schedule"
            type="datetime-local"
            value={form.publishAt}
            onChange={(event) => form.setPublishAt(event.target.value)}
          />

          <small className="pj-field-hint">
            With a future time set, Publish keeps this as a draft. It goes live
            on or after that time — checked automatically every few minutes
            once the scheduler is configured, otherwise on your next desk visit.
          </small>
        </div>

        <label className="pj-check-label">
          <input
            type="checkbox"
            checked={form.sendLetter}
            onChange={(event) => form.setSendLetter(event.target.checked)}
          />
          Send the letter on publish
        </label>
      </div>


        </div>
      </details>

          </section>
        </aside>
        <section className="pj-manuscript-body" aria-label="Article body">
          <div className="pj-manuscript-rule">
            <span>Article body</span>
            <span>Type “/” for blocks and footnotes</span>
          </div>
      <TiptapEditor
        initialDoc={
          mode === "edit" && article ? article.content : undefined
        }
        onChange={form.setDoc}
        onReady={onEditorReady}
      />

        </section>
      </div>

      {/* ---------------------------------------------------------
          ACTION BAR
          --------------------------------------------------------- */}

      <div className="pj-actionbar">
        <span
          className={`pj-save-pill ${
            form.statusLabel === "Saved" ? "ok" : form.saveFailed ? "failed" : ""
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
          {form.busy === "saving"
            ? "Saving…"
            : mode === "edit"
              ? "Save changes"
              : "Save draft"}
        </button>

        <button
          type="button"
          className="btn-primary"
          disabled={Boolean(form.busy)}
          onClick={() => void form.persist("published")}
        >
          {form.busy === "publishing"
            ? "Publishing…"
            : form.isPublished
              ? "Update live article"
              : scheduleLabel === "Schedule"
              ? "Schedule"
              : "Publish"}
        </button>

        {mode === "edit" && article && (
          <button
            type="button"
            className="btn-ghost"
            disabled={Boolean(form.busy)}
            onClick={() => void form.saveSnapshot()}
            title="Save a restore point for this article"
          >
            Snapshot
          </button>
        )}

        {mode === "edit" && article && (
          <>
            <Link
              href={`/admin/preview/${article.id}`}
              target="_blank"
              className="btn-ghost"
            >
              Preview saved ↗
            </Link>

            {form.isDirty && (
              <span className="pj-actionbar-note">Unsaved edits will not appear in preview.</span>
            )}

            {form.isPublished && (
              <Link
                href={`/journal/${form.slug}`}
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

      {mode === "edit" && article && (
        <RevisionsPanel articleId={article.id} hasUnsavedEdits={form.isDirty} />
      )}
    </form>
  );
}
