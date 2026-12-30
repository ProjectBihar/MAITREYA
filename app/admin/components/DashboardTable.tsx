"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { DashboardRow } from "../../../lib/types";
import { LOCALES, LOCALE_META } from "../../../lib/i18n/config";
import ArticleRowActions from "./ArticleRowActions";

type Tab = "all" | "draft" | "published";

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function articleState(
  row: DashboardRow,
  nowMs: number | null
): { label: string; tone: string } {
  if (row.status === "published") return { label: "Published", tone: "live" };
  if (row.publish_at) {
    const at = new Date(row.publish_at).getTime();
    if (!Number.isNaN(at)) {
      if (nowMs !== null && at <= nowMs) {
        return { label: "Overdue · awaiting admin visit", tone: "overdue" };
      }
      return {
        label: `Scheduled · ${new Date(at).toLocaleString("en-GB", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          timeZone: nowMs === null ? "UTC" : undefined,
        })}`,
        tone: "scheduled",
      };
    }
  }
  return { label: "Draft", tone: "draft" };
}

export default function DashboardTable({ rows }: { rows: DashboardRow[] }) {
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  const counts = useMemo(
    () => ({
      all: rows.length,
      draft: rows.filter((r) => r.status !== "published").length,
      published: rows.filter((r) => r.status === "published").length,
    }),
    [rows]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();

    return rows.filter((row) => {
      if (tab === "draft" && row.status === "published") return false;
      if (tab === "published" && row.status !== "published") return false;

      if (!q) return true;

      return (
        row.title.toLowerCase().includes(q) ||
        row.authorName.toLowerCase().includes(q)
      );
    });
  }, [rows, tab, query]);

  if (rows.length === 0) {
    return (
      <div className="pj-empty">
        <strong>No articles yet</strong>

        <p>Create your first piece to begin building the journal.</p>

        <Link href="/admin/new" className="admin-text-link">
          Create an article →
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="pj-dash-toolbar">
        <div className="pj-tabs" aria-label="Article status filter">
          {(["all", "draft", "published"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              className={tab === key ? "on" : ""}
              onClick={() => setTab(key)}
            >
              {key === "all"
                ? `All (${counts.all})`
                : key === "draft"
                  ? `Not live (${counts.draft})`
                  : `Published (${counts.published})`}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="pj-search-input"
          placeholder="Filter by title or author…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Filter articles"
        />
      </div>

      <div className="pj-table">
        {visible.map((row) => (
          <article className="pj-row" key={row.id}>
            <Link
              href={row.status === "published" ? `/journal/${row.slug}` : `/admin/preview/${row.id}`}
              className="pj-thumb"
              style={
                row.coverUrl
                  ? { backgroundImage: `url("${row.coverUrl}")` }
                  : undefined
              }
              aria-label={`${row.status === "published" ? "Read" : "Preview"} ${row.title}`}
            >
              {!row.coverUrl && <span>—</span>}
            </Link>

            <div className="pj-row-main">
              <div className="pj-row-titleline">
                <Link href={`/admin/edit/${row.slug}`} className="pj-row-title">
                  {row.title}
                </Link>

                <span
                  className={`pj-chip ${articleState(row, nowMs).tone}`}
                  suppressHydrationWarning
                >
                  {articleState(row, nowMs).label}
                </span>
              </div>

              <p className="pj-row-meta" suppressHydrationWarning>
                {row.authorName}{row.categoryName ? ` · ${row.categoryName}` : ""}
                {row.published_at ? ` · ${formatDate(row.published_at)}` : ""}
              </p>
              <p className="pj-row-detail">
                /journal/{row.slug}
                {typeof row.view_count === "number" ? ` · ${row.view_count.toLocaleString("en-GB")} views` : ""}
              </p>
              <div className="pj-row-langs" aria-label="Language versions">
                {LOCALES.map((loc) => {
                  const status =
                    row.translationStatuses?.[loc] ??
                    (loc === "en" && row.status === "published"
                      ? "published"
                      : loc === "en"
                        ? "draft"
                        : undefined);
                  const stateClass =
                    status === "published"
                      ? "is-published"
                      : status === "draft"
                        ? "is-draft"
                        : "is-empty";
                  const stateLabel =
                    status === "published"
                      ? "published"
                      : status === "draft"
                        ? "draft"
                        : "missing";
                  return (
                    <span
                      key={loc}
                      className={`pj-lang-badge ${stateClass}`}
                      title={`${LOCALE_META[loc].englishName}: ${stateLabel}`}
                    >
                      {loc.toUpperCase()}
                      {status === "published" ? " ✓" : status === "draft" ? " •" : ""}
                    </span>
                  );
                })}
              </div>
            </div>

            <ArticleRowActions row={row} />
          </article>
        ))}

        {visible.length === 0 && (
          <p className="pj-empty">No articles match this filter.</p>
        )}
      </div>
    </>
  );
}
