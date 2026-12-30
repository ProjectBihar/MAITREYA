"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Editor as TiptapEditorInstance } from "@tiptap/core";
import { formatArticleLabel } from "../../../lib/article-format";
import { createClient } from "../../../lib/supabase/client";
import { LOCALES, LOCALE_META, type Locale } from "../../../lib/i18n/config";
import type { ArticleTranslation, RightsStatus } from "../../../lib/types";
import { wordCount, readingTimeMinutes, type ArticleContent } from "../../../lib/content-model";
import {
  useArticleForm,
  type ExistingArticle,
  type Option,
} from "./useArticleForm";
import {
  isDraftFilled,
  useArticleTranslations,
  type TranslationDraft,
} from "./useArticleTranslations";
import TiptapEditor from "./TiptapEditor";
import PullQuotesInput from "./PullQuotesInput";
import RevisionsPanel from "./RevisionsPanel";
import SocialCardSection from "./SocialCardSection";

export default function ArticleForm({
  mode,
  authors: initialAuthors,
  categories: initialCategories,
  article,
  initialTranslations,
  onEditorReady,
}: {
  mode: "new" | "edit";
  authors: Option[];
  categories: Option[];
  article?: ExistingArticle;
  initialTranslations?: ArticleTranslation[];
  onEditorReady?: (editor: TiptapEditorInstance) => void;
}) {
  const supabase = useMemo(() => createClient(), []);
  const translations = useArticleTranslations({
    supabase,
    articleId: article?.id,
    articleSlug: article?.slug,
    initialRows: initialTranslations,
  });
  const form = useArticleForm(
    mode,
    initialAuthors,
    initialCategories,
    article,
    async (info) => {
      await translations.saveTranslation(
        "en",
        info.effectiveStatus,
        {
          title: info.title,
          summary: info.summary ?? "",
          body: info.body,
          metaDescription: info.metaDescription ?? "",
          correctedNote: info.correctedNote ?? "",
        },
        {
          articleIdOverride: info.articleId,
          articleSlugOverride: info.slug,
          silent: info.silent,
          quietSuccess: true,
          manageBusy: false,
          publishedAtOverride: info.publishedAt,
        }
      );
    }
  );

  const [activeLocale, setActiveLocale] = useState<Locale>("en");
  const [authors, setAuthors] = useState(initialAuthors);
  const [categories, setCategories] = useState(initialCategories);

  const [newAuthorName, setNewAuthorName] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showAuthorInput, setShowAuthorInput] = useState(false);
  const [showCategoryInput, setShowCategoryInput] = useState(false);
  const [publishingDetailsOpen, setPublishingDetailsOpen] = useState(
    Boolean(article?.publish_at || article?.corrected_note)
  );

  const isEnglish = activeLocale === "en";
  const activeDraft = translations.drafts[activeLocale];
  const anyBusy = Boolean(form.busy) || Boolean(translations.busyLocale);

  const englishOverlay: Partial<TranslationDraft> = {
    title: form.title,
    summary: form.subtitle,
    body: form.doc,
    metaDescription: form.metaDescription,
    correctedNote: form.correctedNote,
  };

  const scheduleLabel =
    form.publishAt &&
    !Number.isNaN(new Date(form.publishAt).getTime()) &&
    new Date(form.publishAt).getTime() > Date.now() &&
    !form.isPublished
      ? "Schedule"
      : "Publish";

  const socialCardLiveHref =
    mode === "edit" && article && form.isPublished && !form.isDirty
      ? `/api/og/${form.slug}`
      : null;

  function tabStatus(locale: Locale): { label: string; cls: string } {
    if (locale === "en") {
      if (form.isPublished) return { label: "Published", cls: "is-published" };
      if (form.title.trim() || translations.drafts.en.saved) {
        return { label: "Draft", cls: "is-draft" };
      }
      return { label: "Empty", cls: "is-empty" };
    }
    const d = translations.drafts[locale];
    if (d.status === "published") return { label: "Published", cls: "is-published" };
    if (d.saved || isDraftFilled(d) || d.title.trim()) {
      return { label: "Draft", cls: "is-draft" };
    }
    return { label: "Empty", cls: "is-empty" };
  }

  async function handleSaveEnglish(targetStatus: "draft" | "published") {
    await form.persist(targetStatus);
  }

  async function handleSaveCurrentPreserving() {
    if (isEnglish) {
      await form.persistPreservingStatus();
    } else {
      await translations.saveTranslation(activeLocale, "draft");
    }
  }

  async function handlePublishCurrent() {
    if (isEnglish) {
      await handleSaveEnglish("published");
    } else {
      await translations.saveTranslation(activeLocale, "published");
    }
  }

  async function handlePublishAll() {
    await translations.publishAllFilled(englishOverlay, () =>
      form.persist("published")
    );
  }

  async function handleCreateAuthor() {
    if (!newAuthorName.trim()) return;
    const created = await form.createAuthor(newAuthorName);
    if (created) {
      setAuthors((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      form.setAuthorId(created.id);
      setNewAuthorName("");
      setShowAuthorInput(false);
    }
  }

  async function handleCreateCategory() {
    if (!newCategoryName.trim()) return;
    const created = await form.createCategory(newCategoryName);
    if (created) {
      setCategories((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      form.setCategoryId(created.id);
      setNewCategoryName("");
      setShowCategoryInput(false);
    }
  }

  const activeWords = isEnglish
    ? form.stats.words
    : wordCount(activeDraft.body as ArticleContent);
  const activeMinutes = isEnglish
    ? form.stats.minutes
    : readingTimeMinutes(activeDraft.body as ArticleContent);

  return (
    <form
      className="pj-article-form"
      onSubmit={(event) => {
        event.preventDefault();
        void handleSaveCurrentPreserving();
      }}
    >
      <div
        className="pj-lang-tabs"
        role="tablist"
        aria-label="Article language versions"
      >
        {LOCALES.map((locale) => {
          const meta = LOCALE_META[locale];
          const status = tabStatus(locale);
          const active = activeLocale === locale;
          return (
            <button
              key={locale}
              type="button"
              role="tab"
              aria-selected={active}
              className={`pj-lang-tab${active ? " is-active" : ""}`}
              onClick={() => setActiveLocale(locale)}
            >
              <span className={`pj-lang-dot ${status.cls}`} aria-hidden="true" />
              <span className="pj-lang-tab-name" lang={meta.htmlLang}>
                {meta.label}
              </span>
              <span className="pj-lang-tab-code">{locale.toUpperCase()}</span>
              <span className="pj-lang-tab-status">{status.label}</span>
            </button>
          );
        })}
      </div>

      {!isEnglish && mode === "new" && (
        <p className="pj-lang-notice" role="status">
          Save the English draft first to create this article, then add and publish{" "}
          {LOCALE_META[activeLocale].englishName}.
        </p>
      )}

      <div className="pj-writing-grid">
        <div className="pj-manuscript-head">
          <p className="admin-eyebrow">
            MANUSCRIPT · {LOCALE_META[activeLocale].englishName.toUpperCase()}
          </p>

          {isEnglish ? (
            <>
              <input
                className="pj-input pj-title-input"
                value={form.title}
                onChange={(event) => form.updateTitle(event.target.value)}
                placeholder="Headline"
                aria-label="English headline"
                lang="en"
              />

              <textarea
                className="pj-input pj-subtitle-input"
                value={form.subtitle}
                rows={2}
                onChange={(event) => form.setSubtitle(event.target.value)}
                placeholder="Standfirst — one or two sentences beneath the headline."
                aria-label="English standfirst"
                lang="en"
              />
            </>
          ) : (
            <>
              <input
                className="pj-input pj-title-input"
                value={activeDraft.title}
                onChange={(event) =>
                  translations.updateField(activeLocale, "title", event.target.value)
                }
                placeholder={`${LOCALE_META[activeLocale].englishName} headline`}
                aria-label={`${LOCALE_META[activeLocale].englishName} headline`}
                lang={activeLocale}
              />

              <textarea
                className="pj-input pj-subtitle-input"
                value={activeDraft.summary}
                rows={2}
                onChange={(event) =>
                  translations.updateField(activeLocale, "summary", event.target.value)
                }
                placeholder={`${LOCALE_META[activeLocale].englishName} summary / standfirst`}
                aria-label={`${LOCALE_META[activeLocale].englishName} summary`}
                lang={activeLocale}
              />
            </>
          )}
        </div>

        <aside className="pj-writing-aside" aria-label="Article settings">
          <section className="pj-side-section">
            <p className="admin-eyebrow">
              {LOCALE_META[activeLocale].englishName.toUpperCase()} DETAILS
            </p>

            <label className="pj-field">
              <span className="pj-field-name">
                Image caption ({activeLocale.toUpperCase()})
              </span>
              <input
                type="text"
                lang={activeLocale}
                value={activeDraft.imageCaption}
                onChange={(event) =>
                  translations.updateField(
                    activeLocale,
                    "imageCaption",
                    event.target.value
                  )
                }
                placeholder="Localized caption for the cover image (optional)"
              />
            </label>

            <PullQuotesInput
              quotes={activeDraft.pullQuotes}
              lang={activeLocale}
              disabled={anyBusy}
              onChange={(next) =>
                translations.updateField(activeLocale, "pullQuotes", next)
              }
            />

            {!isEnglish && (
              <>
                <label className="pj-field">
                  <span className="pj-field-name">
                    Search description ({activeLocale.toUpperCase()})
                  </span>
                  <textarea
                    className="pj-input pj-meta-desc-input"
                    rows={2}
                    lang={activeLocale}
                    value={activeDraft.metaDescription}
                    onChange={(event) =>
                      translations.updateField(
                        activeLocale,
                        "metaDescription",
                        event.target.value
                      )
                    }
                    placeholder="Optional description for search and link previews"
                  />
                </label>

                {activeDraft.status === "published" && (
                  <label className="pj-field">
                    <span className="pj-field-name">
                      Correction note ({activeLocale.toUpperCase()})
                    </span>
                    <textarea
                      className="pj-input pj-correction-input"
                      rows={2}
                      lang={activeLocale}
                      value={activeDraft.correctedNote}
                      onChange={(event) =>
                        translations.updateField(
                          activeLocale,
                          "correctedNote",
                          event.target.value
                        )
                      }
                      placeholder="Shown on the live article when saved"
                    />
                  </label>
                )}
              </>
            )}
          </section>

          <section className="pj-side-section">
            <details open={!isEnglish} className="pj-publishing-details">
              <summary>
                Translation credit & rights <span>Original work metadata</span>
              </summary>
              <div className="pj-publishing-details-body">
                <label className="pj-field">
                  <span className="pj-field-name">Original title</span>
                  <input
                    type="text"
                    value={activeDraft.originalTitle}
                    onChange={(event) =>
                      translations.updateField(
                        activeLocale,
                        "originalTitle",
                        event.target.value
                      )
                    }
                    placeholder="Title of the original work"
                  />
                </label>
                <label className="pj-field">
                  <span className="pj-field-name">Original author</span>
                  <input
                    type="text"
                    value={activeDraft.originalAuthor}
                    onChange={(event) =>
                      translations.updateField(
                        activeLocale,
                        "originalAuthor",
                        event.target.value
                      )
                    }
                    placeholder="Author of the original work"
                  />
                </label>
                <label className="pj-field">
                  <span className="pj-field-name">Source link</span>
                  <input
                    type="url"
                    value={activeDraft.sourceUrl}
                    onChange={(event) =>
                      translations.updateField(
                        activeLocale,
                        "sourceUrl",
                        event.target.value
                      )
                    }
                    placeholder="https://…"
                  />
                </label>
                <label className="pj-field">
                  <span className="pj-field-name">Translator</span>
                  <input
                    type="text"
                    value={activeDraft.translator}
                    onChange={(event) =>
                      translations.updateField(
                        activeLocale,
                        "translator",
                        event.target.value
                      )
                    }
                    placeholder="Translator name"
                  />
                </label>
                <label className="pj-field">
                  <span className="pj-field-name">Rights</span>
                  <select
                    value={activeDraft.rightsStatus}
                    onChange={(event) =>
                      translations.updateField(
                        activeLocale,
                        "rightsStatus",
                        event.target.value as "" | RightsStatus
                      )
                    }
                  >
                    <option value="">Not specified</option>
                    <option value="public_domain">Public domain</option>
                    <option value="permission_received">
                      Permission received
                    </option>
                  </select>
                </label>
              </div>
            </details>
          </section>

          <section className="pj-side-section">
            <p className="admin-eyebrow">STORY DETAILS</p>
            <div className="pj-meta-grid">
              <div className="pj-field">
                <label className="pj-field-name" htmlFor="article-author">
                  Author
                </label>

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
                    <button
                      type="button"
                      className="pj-mini-btn"
                      onClick={handleCreateAuthor}
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>

              <div className="pj-field">
                <label className="pj-field-name" htmlFor="article-section">
                  Section
                </label>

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
                    <button
                      type="button"
                      className="pj-mini-btn"
                      onClick={handleCreateCategory}
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>

              <div className="pj-field">
                <label className="pj-field-name" htmlFor="article-format">
                  Format
                </label>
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
                      <span>Caption (default / EN)</span>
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
                    disabled={anyBusy}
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
                    disabled={anyBusy}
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
              onToggle={(event) =>
                setPublishingDetailsOpen(event.currentTarget.open)
              }
            >
              <summary>
                Publishing details <span>URL, SEO and schedule</span>
              </summary>
              <div className="pj-publishing-details-body">
                <p className="pj-field-hint">
                  The newest published article leads automatically; the remaining
                  stories appear newest-first. Curate{" "}
                  <Link href="/admin/homepage">Editor’s Picks</Link> separately.
                </p>
                <label className="pj-field">
                  <span className="pj-field-name">
                    Search description (EN)
                  </span>
                  <textarea
                    className="pj-input pj-meta-desc-input"
                    value={form.metaDescription}
                    rows={2}
                    onChange={(event) =>
                      form.setMetaDescription(event.target.value)
                    }
                    placeholder="Optional description for search results"
                  />
                </label>

                {mode === "edit" && form.isPublished && (
                  <label className="pj-field">
                    <span className="pj-field-name">Correction note (EN)</span>
                    <textarea
                      className="pj-input pj-correction-input"
                      value={form.correctedNote}
                      rows={2}
                      onChange={(event) =>
                        form.setCorrectedNote(event.target.value)
                      }
                      placeholder="Shown on the live article when saved"
                    />
                  </label>
                )}

                <div className="pj-meta-grid">
                  <label>
                    <span>URL slug (shared across all languages)</span>

                    <input
                      className="mono"
                      value={form.slug}
                      onChange={(event) => form.updateSlug(event.target.value)}
                      placeholder="article-slug"
                    />
                    {mode === "edit" &&
                      form.isPublished &&
                      form.slug !== article?.slug && (
                        <small className="pj-field-hint" role="status">
                          Changing a live URL can break existing links. The new
                          address takes effect on save.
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
                      With a future time set, Publish keeps this as a draft. It
                      goes live on or after that time — checked automatically
                      every few minutes once the scheduler is configured,
                      otherwise on your next desk visit.
                    </small>
                  </div>

                  <label className="pj-check-label">
                    <input
                      type="checkbox"
                      checked={form.sendLetter}
                      onChange={(event) =>
                        form.setSendLetter(event.target.checked)
                      }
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
            <span>
              Article body · {LOCALE_META[activeLocale].englishName}
            </span>
            <span>Paste keeps paragraphs, headings & quotes</span>
          </div>

          {isEnglish ? (
            <TiptapEditor
              key="editor-en"
              initialDoc={
                mode === "edit" && article ? article.content : undefined
              }
              onChange={form.setDoc}
              onReady={onEditorReady}
              lang="en"
            />
          ) : (
            <TiptapEditor
              key={`editor-${activeLocale}`}
              initialDoc={activeDraft.body}
              onChange={(json) =>
                translations.updateField(activeLocale, "body", json)
              }
              lang={activeLocale}
              placeholder={`Write or paste the ${LOCALE_META[activeLocale].englishName} version here…`}
            />
          )}
        </section>
      </div>

      <div className="pj-actionbar">
        <span
          className={`pj-save-pill ${
            (isEnglish ? form.statusLabel === "Saved" : !activeDraft.dirty && activeDraft.saved)
              ? "ok"
              : form.saveFailed
                ? "failed"
                : ""
          }`}
          role="status"
        >
          {isEnglish
            ? form.statusLabel
            : activeDraft.dirty
              ? "Unsaved"
              : activeDraft.saved
                ? activeDraft.status === "published"
                  ? "Published"
                  : "Saved"
                : "New version"}
        </span>

        <button
          type="submit"
          className="btn-secondary"
          disabled={anyBusy || (!isEnglish && !article?.id)}
        >
          {form.busy === "saving" || translations.busyLocale === activeLocale
            ? "Saving…"
            : isEnglish
              ? mode === "edit"
                ? "Save EN draft / changes"
                : "Save draft"
              : `Save ${activeLocale.toUpperCase()} draft`}
        </button>

        <button
          type="button"
          className="btn-primary"
          disabled={anyBusy || (!isEnglish && !article?.id)}
          onClick={() => void handlePublishCurrent()}
        >
          {form.busy === "publishing" || translations.busyLocale === activeLocale
            ? "Publishing…"
            : isEnglish
              ? form.isPublished
                ? "Update live EN"
                : scheduleLabel === "Schedule"
                  ? "Schedule"
                  : "Publish EN"
              : `Publish ${activeLocale.toUpperCase()}`}
        </button>

        {mode === "edit" && article && (
          <button
            type="button"
            className="btn-secondary"
            disabled={anyBusy}
            onClick={() => void handlePublishAll()}
            title="Publish every language tab that has a headline and body text"
          >
            {translations.busyLocale === "all"
              ? "Publishing all…"
              : "Publish all filled versions"}
          </button>
        )}

        {mode === "edit" && article && isEnglish && (
          <button
            type="button"
            className="btn-ghost"
            disabled={anyBusy}
            onClick={() => void form.saveSnapshot()}
            title="Save a restore point for this article"
          >
            Snapshot
          </button>
        )}

        {mode === "edit" && article && (
          <>
            <Link
              href={`/admin/preview/${article.id}?lang=${activeLocale}`}
              target="_blank"
              className="btn-ghost"
            >
              Preview {activeLocale.toUpperCase()} ↗
            </Link>

            {form.isPublished && (
              <Link
                href={`/journal/${form.slug}?lang=${activeLocale}`}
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
          {activeWords.toLocaleString()} words · {activeMinutes} min read
        </span>
      </div>

      {mode === "edit" && article && (
        <RevisionsPanel articleId={article.id} hasUnsavedEdits={form.isDirty} />
      )}
    </form>
  );
}
