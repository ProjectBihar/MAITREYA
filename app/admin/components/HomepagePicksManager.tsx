"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";
import { revalidatePublic } from "../../../lib/revalidate-client";
import { toast } from "./Toasts";

export type HomepagePickArticle = { id: string; title: string; slug: string; publishedAt: string | null };
const MAX_PICKS = 8;

function GripIcon() {
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3h8M4 8h8M4 13h8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>;
}

export default function HomepagePicksManager({ articles, initialPickIds }: { articles: HomepagePickArticle[]; initialPickIds: string[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [selectedIds, setSelectedIds] = useState(initialPickIds);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const selected = selectedIds.map((id) => articles.find((article) => article.id === id)).filter((article): article is HomepagePickArticle => Boolean(article));
  const visibleArticles = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    const term = query.trim().toLowerCase();
    return articles.filter((article) => !selectedSet.has(article.id) && (!term || article.title.toLowerCase().includes(term) || article.slug.toLowerCase().includes(term)));
  }, [articles, query, selectedIds]);
  const canSave = selectedIds.length === 0 || selectedIds.length >= 3;

  function add(id: string) { setSelectedIds((current) => current.length >= MAX_PICKS || current.includes(id) ? current : [...current, id]); }
  function remove(id: string) { setSelectedIds((current) => current.filter((value) => value !== id)); }

  function reorder(activeId: string, targetId: string) {
    if (activeId === targetId) return;
    setSelectedIds((current) => {
      const from = current.indexOf(activeId);
      const to = current.indexOf(targetId);
      if (from < 0 || to < 0) return current;
      const next = [...current];
      next.splice(from, 1);
      next.splice(to, 0, activeId);
      return next;
    });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, id: string) {
    const index = selectedIds.indexOf(id);
    if (event.key === "ArrowUp" && index > 0) { event.preventDefault(); reorder(id, selectedIds[index - 1]); }
    if (event.key === "ArrowDown" && index < selectedIds.length - 1) { event.preventDefault(); reorder(id, selectedIds[index + 1]); }
  }

  async function save() {
    if (!canSave || saving) return;
    setSaving(true);
    const { error } = await supabase.rpc("set_home_editor_picks", { p_article_ids: selectedIds });
    setSaving(false);
    if (error) { toast(error.message, "error"); return; }
    revalidatePublic(["/"], ["story-cards", "editor-picks"]);
    toast(selectedIds.length ? "Editor’s Picks saved." : "Editor’s Picks are hidden from the homepage.", "success");
    router.refresh();
  }

  return <section className="pj-home-picks-manager">
    <div className="pj-home-picks-summary">
      <div><p>{selected.length} of {MAX_PICKS} selected</p><span>Drag the handle to set the reading order.</span></div>
      <button type="button" className="btn-primary" disabled={!canSave || saving} onClick={() => void save()}>{saving ? "Saving…" : "Save picks"}</button>
    </div>
    {selected.length > 0 && selected.length < 3 && <p className="pj-home-picks-warning" role="status">Choose at least three articles before saving this section.</p>}
    <div className="pj-home-picks-layout">
      <div>
        <div className="pj-list-heading"><h2>Selected order</h2><span>Homepage carousel</span></div>
        {selected.length ? <ol className="pj-home-picks-selected">
          {selected.map((article, index) => <li key={article.id} className={`${draggingId === article.id ? "is-dragging" : ""} ${overId === article.id ? "is-over" : ""}`} onDragOver={(event) => { event.preventDefault(); setOverId(article.id); }} onDrop={(event) => { event.preventDefault(); if (draggingId) reorder(draggingId, article.id); setDraggingId(null); setOverId(null); }}>
            <button type="button" className="pj-drag-handle" draggable onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; setDraggingId(article.id); }} onDragEnd={() => { setDraggingId(null); setOverId(null); }} onKeyDown={(event) => onKeyDown(event, article.id)} aria-label={`Reorder ${article.title}; use Arrow Up or Arrow Down`}><GripIcon /></button>
            <span className="pj-home-picks-position">{index + 1}</span>
            <div className="pj-home-picks-story"><strong>{article.title}</strong><small>/{article.slug}</small></div>
            <div className="pj-home-picks-actions"><button type="button" className="pj-chip-btn danger-ghost" onClick={() => remove(article.id)} aria-label={`Remove ${article.title}`}>Remove</button></div>
          </li>)}
        </ol> : <p className="pj-home-picks-empty">The section is hidden until you select at least three published articles.</p>}
      </div>
      <div>
        <div className="pj-list-heading"><h2>Published articles</h2><span>{visibleArticles.length} available</span></div>
        <input className="pj-search-input" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find an article…" aria-label="Find a published article" />
        <ul className="pj-home-picks-available">{visibleArticles.map((article) => <li key={article.id}><div className="pj-home-picks-story"><strong>{article.title}</strong><small>/{article.slug}</small></div><button type="button" className="btn-secondary" disabled={selected.length >= MAX_PICKS} onClick={() => add(article.id)}>Add</button></li>)}</ul>
      </div>
    </div>
  </section>;
}
