"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";

type Item = {
  id: string;
  label: string;
  hint?: string;
  run: () => void;
};

type ArticleHit = {
  id: string;
  title: string;
  slug: string;
  status: string;
};

/*
 * ⌘K / Ctrl+K command palette (Phase 7).
 * Static navigation + debounced article search (browser client,
 * RLS-gated). Arrow keys navigate; Enter runs.
 */
export default function CommandPalette() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [hits, setHits] = useState<ArticleHit[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((v) => !v);
      }

      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    setQuery("");
    setActive(0);
    setHits([]);
    requestAnimationFrame(() => inputRef.current?.focus());

    function containFocus(event: KeyboardEvent) {
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>("input, button, a[href]") ?? []
      ).filter((element) => !element.hasAttribute("disabled"));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!dialogRef.current?.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", containFocus);
    return () => {
      document.removeEventListener("keydown", containFocus);
      previousFocus?.focus();
    };
  }, [open]);

  /* Debounced article search */
  useEffect(() => {
    if (!open) return;

    const q = query.trim();
    if (!q) {
      setHits([]);
      return;
    }

    const timer = setTimeout(() => {
      void supabase
        .from("articles")
        .select("id, title, slug, status")
        .ilike("title", `%${q}%`)
        .limit(6)
        .then(({ data }) =>
          setHits((data ?? []) as unknown as ArticleHit[])
        );
    }, 220);

    return () => clearTimeout(timer);
  }, [query, open, supabase]);

  const items: Item[] = useMemo(() => {
    const nav: Item[] = [
      { id: "nav-dash", label: "Dashboard", hint: "/admin", run: () => router.push("/admin") },
      { id: "nav-new", label: "New article", hint: "/admin/new", run: () => router.push("/admin/new") },
      { id: "nav-media", label: "Media library", hint: "/admin/media", run: () => router.push("/admin/media") },
      { id: "nav-authors", label: "Authors", hint: "/admin/authors", run: () => router.push("/admin/authors") },
      { id: "nav-sections", label: "Sections", hint: "/admin/sections", run: () => router.push("/admin/sections") },
      { id: "nav-site", label: "View live site", hint: "/", run: () => window.open("/", "_blank") },
    ];

    const q = query.trim().toLowerCase();

    const navMatches = q
      ? nav.filter((i) => i.label.toLowerCase().includes(q))
      : nav;

    const articleItems: Item[] = hits.map((hit) => ({
      id: `art-${hit.id}`,
      label: hit.title,
      hint: hit.status === "published" ? "Live · edit" : "Draft · edit",
      run: () => router.push(`/admin/edit/${hit.slug}`),
    }));

    return [...navMatches, ...articleItems];
  }, [query, hits, router]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  if (!open) return null;

  function runItem(item: Item | undefined) {
    if (!item) return;
    setOpen(false);
    item.run();
  }

  function onInputKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => Math.min(items.length - 1, i + 1));
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    }

    if (event.key === "Enter") {
      event.preventDefault();
      runItem(items[active]);
    }
  }

  return (
    <>
      <div
        className="pj-palette-backdrop"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <div ref={dialogRef} className="pj-palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <input
          ref={inputRef}
          className="pj-palette-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onInputKeyDown}
          placeholder="Search articles or jump to…"
          aria-label="Command palette search"
        />

        <ul className="pj-palette-list">
          {items.length === 0 && (
            <li className="pj-revisions-empty">No matches.</li>
          )}

          {items.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                className={`pj-palette-item ${index === active ? "active" : ""}`}
                onMouseEnter={() => setActive(index)}
                onClick={() => runItem(item)}
              >
                {item.label}

                {item.hint && (
                  <span className="pj-palette-hint">{item.hint}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
