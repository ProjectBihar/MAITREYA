"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "./Toasts";

type Revision = {
  id: string;
  title: string;
  origin: "publish" | "manual" | "pre-restore";
  created_at: string;
};

const ORIGIN_LABEL: Record<Revision["origin"], string> = {
  publish: "Published",
  manual: "Snapshot",
  "pre-restore": "Before restore",
};

/*
 * Revision history (Phase 7): lists recent restore points for the
 * article and restores them (two-step inline confirm). Restores are
 * themselves snapshotted server-side, so nothing is ever lost.
 */
export default function RevisionsPanel({ articleId, hasUnsavedEdits }: { articleId: string; hasUnsavedEdits: boolean }) {
  const [open, setOpen] = useState(false);
  const [revisions, setRevisions] = useState<Revision[] | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    if (!open || loaded.current) return;

    loaded.current = true;
    setLoadError(false);

    void fetch(`/api/revisions?articleId=${articleId}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Revision request failed");
        return response.json();
      })
      .then((data) => setRevisions(data.revisions ?? []))
      .catch(() => {
        loaded.current = false;
        setLoadError(true);
      });
  }, [open, articleId]);

  async function restore(revisionId: string) {
    if (hasUnsavedEdits) {
      toast("Save your current edits before restoring a revision.", "error");
      return;
    }
    setBusy(true);

    try {
      const res = await fetch("/api/revisions/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revisionId }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast(data.error ?? "Restore failed.", "error");
        return;
      }

      // A server refresh alone can leave Tiptap and local form state holding
      // the pre-restore document. Remount the editor from the saved article.
      window.location.reload();
    } catch {
      toast("Could not restore this revision. Check your connection and try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <details
      className="pj-revisions"
      onToggle={(event) =>
        setOpen((event.target as HTMLDetailsElement).open)
      }
    >
      <summary>Revision history</summary>

      {hasUnsavedEdits && (
        <p className="pj-revisions-empty" role="status">
          Save the current article before restoring an earlier version.
        </p>
      )}

      {loadError ? (
        <p className="pj-revisions-empty" role="alert">
          Could not load restore points. Close and reopen this section to retry.
        </p>
      ) : !revisions ? (
        <p className="pj-revisions-empty">Loading…</p>
      ) : revisions.length === 0 ? (
        <p className="pj-revisions-empty">
          No restore points yet. Snapshots are captured on every publish,
          before every restore, and via the Snapshot button.
        </p>
      ) : (
        <ul className="pj-revisions-list">
          {revisions.map((revision) => (
            <li key={revision.id}>
              <span className="pj-revision-origin">
                {ORIGIN_LABEL[revision.origin]}
              </span>

              <span className="pj-revision-date">
                {formatDate(revision.created_at)}
              </span>

              <span className="pj-revision-title">
                {revision.title}
              </span>

              {confirming === revision.id ? (
                <span className="pj-revision-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={busy || hasUnsavedEdits}
                    onClick={() => void restore(revision.id)}
                  >
                    Confirm restore
                  </button>

                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setConfirming(null)}
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="pj-mini-btn"
                  onClick={() => setConfirming(revision.id)}
                >
                  Restore
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
