"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";
import { revalidatePublic } from "../../../lib/revalidate-client";
import { toast } from "./Toasts";

export type HomepagePickArticle = {
  id: string;
  title: string;
  slug: string;
  publishedAt: string | null;
};

const MAX_PICKS = 8;

export default function HomepagePicksManager({
  articles,
  initialPickIds,
}: {
  articles: HomepagePickArticle[];
  initialPickIds: string[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const [selectedIds, setSelectedIds] = useState(initialPickIds);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const selected = selectedIds
    .map((id) => articles.find((article) => article.id === id))
    .filter((article): article is HomepagePickArticle => Boolean(article));
  const visibleArticles = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    const term = query.trim().toLowerCase();
    return articles.filter(
      (article) =>
        !selectedSet.has(article.id) &&
        (!term ||
          article.title.toLowerCase().includes(term) ||
          article.slug.toLowerCase().includes(term))
    );
  }, [articles, query, selectedIds]);

  const canSave = selectedIds.length === 0 || selectedIds.length >= 3;

  function add(articleId: string) {
    setSelectedIds((current) =>
      current.length >= MAX_PICKS || current.includes(articleId)
        ? current
        : [...current, articleId]
    );
  }

  function remove(articleId: string) {
    setSelectedIds((current) => current.filter((id) => id !== articleId));
  }

  function move(articleId: string, direction: -1 | 1) {
    setSelectedIds((current) => {
      const from = current.indexOf(articleId);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= current.length) return current;

      const next = [...current];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  }

  async function save() {
    if (!canSave || saving) return;

    setSaving(true);
    const { error } = await supabase.rpc("set_home_editor_picks", {
      p_article_ids: selectedIds,
    });
    setSaving(false);

    if (error) {
      toast(error.message, "error");
      return;
    }

    revalidatePublic(["/"], ["story-cards", "editor-picks"]);
    toast(
      selectedIds.length
        ? "Editor’s Picks saved."
        : "Editor’s Picks are hidden from the homepage.",
      "success"
    );
    router.refresh();
  }

  return (
    <section className="pj-home-picks-manager">
      <div className="pj-home-picks-summary">
        <p>
          {selected.length} of {MAX_PICKS} selected
        </p>
        <button
          type="button"
          className="pj-primary-btn"
          disabled={!canSave || saving}
          onClick={() => void save()}
        >
          {saving ? "Saving…" : "Save Editor’s Picks"}
        </button>
      </div>

      {selected.length > 0 && selected.length < 3 && (
        <p className="pj-home-picks-warning" role="status">
          Choose at least three articles before saving this section.
        </p>
      )}

      <div className="pj-home-picks-layout">
        <div>
          <h2>Selected order</h2>
          {selected.length ? (
            <ol className="pj-home-picks-selected">
              {selected.map((article, index) => (
                <li key={article.id}>
                  <span className="pj-home-picks-position">{index + 1}</span>
                  <div>
                    <strong>{article.title}</strong>
                    <small>/{article.slug}</small>
                  </div>
                  <div className="pj-home-picks-actions">
                    <button
                      type="button"
                      onClick={() => move(article.id, -1)}
                      disabled={index === 0}
                      aria-label={`Move ${article.title} earlier`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => move(article.id, 1)}
                      disabled={index === selected.length - 1}
                      aria-label={`Move ${article.title} later`}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(article.id)}
                      aria-label={`Remove ${article.title}`}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="pj-home-picks-empty">
              The section is hidden until you select at least three published articles.
            </p>
          )}
        </div>

        <div>
          <h2>Published articles</h2>
          <input
            className="pj-search-input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find an article…"
            aria-label="Find a published article"
          />
          <ul className="pj-home-picks-available">
            {visibleArticles.map((article) => (
              <li key={article.id}>
                <div>
                  <strong>{article.title}</strong>
                  <small>/{article.slug}</small>
                </div>
                <button
                  type="button"
                  disabled={selected.length >= MAX_PICKS}
                  onClick={() => add(article.id)}
                >
                  Add
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
