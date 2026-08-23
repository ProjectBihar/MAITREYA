"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { DashboardRow } from "../../../lib/types";
import ArticleRowActions from "./ArticleRowActions";

type Tab = "all" | "draft" | "published";

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function DashboardTable({ rows }: { rows: DashboardRow[] }) {
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");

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
      <div className="admin-message">
        <h3>No articles yet</h3>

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
        <div className="pj-tabs" role="tablist">
          {(["all", "draft", "published"] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={tab === key ? "on" : ""}
              onClick={() => setTab(key)}
            >
              {key === "all"
                ? `All (${counts.all})`
                : key === "draft"
                  ? `Drafts (${counts.draft})`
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
              href={`/journal/${row.slug}`}
              className="pj-thumb"
              style={
                row.coverUrl
                  ? { backgroundImage: `url("${row.coverUrl}")` }
                  : undefined
              }
              aria-label={`Open ${row.title}`}
            >
              {!row.coverUrl && <span>—</span>}
            </Link>

            <div className="pj-row-main">
              <div className="pj-row-titleline">
                <Link href={`/admin/edit/${row.slug}`} className="pj-row-title">
                  {row.title}
                </Link>

                <span
                  className={`pj-chip ${
                    row.status === "published" ? "live" : "draft"
                  }`}
                >
                  {row.status === "published" ? "Live" : "Draft"}
                </span>

                {row.featured && (
                  <span className="pj-chip featured">
                    Featured{row.editorial_order ? ` · ${row.editorial_order}` : ""}
                  </span>
                )}

                {!row.featured &&
                  row.status !== "published" &&
                  row.publish_at &&
                  new Date(row.publish_at).getTime() > Date.now() && (
                    <span className="pj-chip scheduled">
                      Scheduled ·{" "}
                      {new Date(row.publish_at).toLocaleString("en-GB", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
              </div>

              <p className="pj-row-meta">
                /journal/{row.slug} · {row.authorName}
                {row.categoryName ? ` · ${row.categoryName}` : ""} ·{" "}
                {formatDate(row.published_at)}
                {typeof row.view_count === "number" &&
                  ` · ${row.view_count.toLocaleString()} views`}
              </p>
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
