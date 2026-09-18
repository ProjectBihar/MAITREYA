"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import { slugify } from "../../../lib/slug";
import { toast } from "./Toasts";

export type TaxonomyItem = {
  id: string;
  name: string;
  slug: string | null;
  bio?: string | null;
  usage: number;
};

/**
 * Shared CRUD surface for Authors and Sections. Deletion is blocked
 * with a clear explanation while articles still reference the item.
 */
export default function TaxonomyManager({
  kind,
  items,
}: {
  kind: "authors" | "categories";
  items: TaxonomyItem[];
}) {
  const router = useRouter();
  const supabase = createClient();

  const isAuthors = kind === "authors";
  const label = isAuthors ? "Author" : "Section";

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);

  async function create(event: React.FormEvent) {
    event.preventDefault();

    const clean = name.trim();
    if (!clean) {
      toast(`Enter a ${label.toLowerCase()} name.`, "error");
      return;
    }

    setBusy(true);

    const payload: Record<string, unknown> = isAuthors
      ? { name: clean, bio: bio.trim() || null, slug: slugify(clean) }
      : { name: clean, slug: slugify(clean) };

    const { data: created, error } = await supabase.from(kind).insert(payload).select("id").maybeSingle();

    setBusy(false);

    if (error || !created) {
      toast(error?.message ?? `${label} was not created.`, "error");
      return;
    }

    toast(`${label} added.`, "success");
    setName("");
    setBio("");
    router.refresh();
  }

  async function updateItem(id: string, nextName: string, nextBio: string) {
    if (!nextName.trim()) {
      toast(`${label} name cannot be empty.`, "error");
      return;
    }
    setBusy(true);

    const payload: Record<string, unknown> = isAuthors
      ? { name: nextName.trim(), bio: nextBio.trim() || null }
      : { name: nextName.trim() };

    const { data: saved, error } = await supabase
      .from(kind).update(payload).eq("id", id).select("id").maybeSingle();

    setBusy(false);

    if (error || !saved) {
      toast(error?.message ?? "No record was changed. Refresh and try again.", "error");
      return;
    }

    toast("Saved.", "success");
    router.refresh();
  }

  async function remove(item: TaxonomyItem) {
    if (item.usage > 0) {
      setConfirming(null);
      toast(
        `${item.name} is credited on ${item.usage} article${item.usage === 1 ? "" : "s"} — reassign those first.`,
        "error"
      );
      return;
    }

    setBusy(true);

    const { data: deleted, error } = await supabase
      .from(kind).delete().eq("id", item.id).select("id").maybeSingle();

    setBusy(false);
    setConfirming(null);

    if (error || !deleted) {
      toast(error?.message ?? "Nothing was removed. Refresh and try again.", "error");
      return;
    }

    toast(`${label} removed.`, "success");
    router.refresh();
  }

  return (
    <div className="pj-taxonomy">
      <form className="pj-taxonomy-create" onSubmit={(event) => void create(event)}>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={`New ${label.toLowerCase()} name`}
          aria-label={`${label} name`}
        />

        {isAuthors && (
          <input
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            placeholder="Short bio (shows on the author page)"
            aria-label="Author bio"
          />
        )}

        <button type="submit" className="btn-primary" disabled={busy}>
          Add {label.toLowerCase()}
        </button>
      </form>

      {items.length === 0 ? (
        <p className="pj-empty">
          Nothing here yet — add the first {label.toLowerCase()} above.
        </p>
      ) : (
        <ul className="pj-taxonomy-list">
          {items.map((item) => (
            <li key={item.id}>
              <EditableRow
                key={item.id + ":" + item.name + ":" + (item.bio ?? "")}
                item={item}
                isAuthors={isAuthors}
                busy={busy}
                confirming={confirming === item.id}
                onAskDelete={() => setConfirming(item.id)}
                onCancelDelete={() => setConfirming(null)}
                onDelete={() => void remove(item)}
                onSave={(nextName, nextBio) => void updateItem(item.id, nextName, nextBio)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EditableRow({
  item,
  isAuthors,
  busy,
  confirming,
  onAskDelete,
  onCancelDelete,
  onDelete,
  onSave,
}: {
  item: TaxonomyItem;
  isAuthors: boolean;
  busy: boolean;
  confirming: boolean;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => void;
  onSave: (name: string, bio: string) => void;
}) {
  const [nameDraft, setNameDraft] = useState(item.name);
  const [bioDraft, setBioDraft] = useState(item.bio ?? "");

  const nameDirty = nameDraft.trim() !== item.name;
  const bioDirty = isAuthors && bioDraft.trim() !== (item.bio ?? "");

  return (
    <details className="pj-taxonomy-row">
      <summary>
        <span className="pj-taxonomy-identity">
          <strong>{item.name}</strong>
          {isAuthors && item.bio && <small>{item.bio}</small>}
          {!isAuthors && item.slug && <small>/journal/category/{item.slug}</small>}
        </span>
        <span className="pj-taxonomy-count">
          {item.usage} article{item.usage === 1 ? "" : "s"}
        </span>
        <span className="pj-taxonomy-edit-label" aria-hidden="true">Edit <span>↘</span></span>
      </summary>

      <div className="pj-taxonomy-edit">
        <div className="pj-taxonomy-fields">
          <label>
            <span>{isAuthors ? "Author name" : "Section name"}</span>
            <input
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              aria-label={`${isAuthors ? "Author" : "Section"} name`}
            />
          </label>

          {isAuthors && (
            <label>
              <span>Short biography</span>
              <input
                value={bioDraft}
                placeholder="Bio…"
                onChange={(event) => setBioDraft(event.target.value)}
                aria-label="Author bio"
              />
            </label>
          )}
        </div>

        <div className="pj-taxonomy-side">
          {(nameDirty || bioDirty) && (
            <>
              <button type="button" className="btn-primary" disabled={busy} onClick={() => onSave(nameDraft, bioDraft)}>
                Save changes
              </button>
              <button type="button" className="btn-ghost" onClick={() => { setNameDraft(item.name); setBioDraft(item.bio ?? ""); }}>
                Discard edits
              </button>
            </>
          )}

          {confirming ? (
            <>
              <button type="button" className="pj-chip-btn danger" onClick={onDelete} disabled={busy}>
                Confirm removal
              </button>
              <button type="button" className="pj-chip-btn" onClick={onCancelDelete}>Keep</button>
            </>
          ) : (
            <button type="button" className="pj-chip-btn danger-ghost" onClick={onAskDelete} disabled={busy}>
              Remove {isAuthors ? "author" : "section"}…
            </button>
          )}
        </div>
      </div>
    </details>
  );
}
