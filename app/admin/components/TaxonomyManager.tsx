"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import { slugify } from "../../../lib/slug";
import { toast } from "./Toasts";

export type TaxonomyItem = {
  id: string;
  name: string;
  name_mai?: string | null;
  name_bho?: string | null;
  name_mag?: string | null;
  slug: string | null;
  bio?: string | null;
  short_bio?: string | null;
  bio_mai?: string | null;
  bio_bho?: string | null;
  bio_mag?: string | null;
  short_bio_mai?: string | null;
  short_bio_bho?: string | null;
  short_bio_mag?: string | null;
  avatar_url?: string | null;
  usage: number;
};

type LocalizedFields = {
  name_mai: string;
  name_bho: string;
  name_mag: string;
  bio_mai: string;
  bio_bho: string;
  bio_mag: string;
  short_bio_mai: string;
  short_bio_bho: string;
  short_bio_mag: string;
};

const NON_EN_LOCALES = [
  { code: "mai", label: "Maithili (मैथिली)" },
  { code: "bho", label: "Bhojpuri (भोजपुरी)" },
  { code: "mag", label: "Magahi (मगही)" },
] as const;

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
  const [shortBio, setShortBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);

  const visibleItems = items.filter((item) => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return true;
    return [
      item.name,
      item.name_mai ?? "",
      item.name_bho ?? "",
      item.name_mag ?? "",
      item.bio ?? "",
      item.short_bio ?? "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(needle);
  });

  async function create(event: React.FormEvent) {
    event.preventDefault();

    const clean = name.trim();
    if (!clean) {
      toast(`Enter a ${label.toLowerCase()} name.`, "error");
      return;
    }

    setBusy(true);

    const payload: Record<string, unknown> = isAuthors
      ? {
          name: clean,
          bio: bio.trim() || null,
          short_bio: shortBio.trim() || null,
          avatar_url: avatar.trim() || null,
          slug: slugify(clean),
        }
      : { name: clean, slug: slugify(clean) };

    const { data: created, error } = await supabase
      .from(kind)
      .insert(payload)
      .select("id")
      .maybeSingle();

    setBusy(false);

    if (error || !created) {
      toast(error?.message ?? `${label} was not created.`, "error");
      return;
    }

    toast(`${label} added.`, "success");
    setName("");
    setBio("");
    setShortBio("");
    setAvatar("");
    router.refresh();
  }

  async function updateItem(
    id: string,
    nextName: string,
    nextBio: string,
    nextShortBio: string,
    nextAvatar: string,
    localized: LocalizedFields
  ) {
    if (!nextName.trim()) {
      toast(`${label} name cannot be empty.`, "error");
      return;
    }
    setBusy(true);

    const payload: Record<string, unknown> = isAuthors
      ? {
          name: nextName.trim(),
          bio: nextBio.trim() || null,
          short_bio: nextShortBio.trim() || null,
          avatar_url: nextAvatar.trim() || null,
          bio_mai: localized.bio_mai.trim() || null,
          bio_bho: localized.bio_bho.trim() || null,
          bio_mag: localized.bio_mag.trim() || null,
          short_bio_mai: localized.short_bio_mai.trim() || null,
          short_bio_bho: localized.short_bio_bho.trim() || null,
          short_bio_mag: localized.short_bio_mag.trim() || null,
        }
      : {
          name: nextName.trim(),
          name_mai: localized.name_mai.trim() || null,
          name_bho: localized.name_bho.trim() || null,
          name_mag: localized.name_mag.trim() || null,
        };

    const { data: saved, error } = await supabase
      .from(kind)
      .update(payload)
      .eq("id", id)
      .select("id")
      .maybeSingle();

    setBusy(false);

    if (error || !saved) {
      toast(
        error?.message ?? "No record was changed. Refresh and try again.",
        "error"
      );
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
      .from(kind)
      .delete()
      .eq("id", item.id)
      .select("id")
      .maybeSingle();

    setBusy(false);
    setConfirming(null);

    if (error || !deleted) {
      toast(
        error?.message ?? "Nothing was removed. Refresh and try again.",
        "error"
      );
      return;
    }

    toast(`${label} removed.`, "success");
    router.refresh();
  }

  return (
    <div className="pj-taxonomy">
      <form
        className={`pj-taxonomy-create${isAuthors ? " is-authors" : ""}`}
        onSubmit={(event) => void create(event)}
      >
        {isAuthors ? (
          <>
            <label>
              <span>Author name</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Ananya Jha"
                aria-label="Author name"
              />
            </label>
            <label>
              <span>Short bio (EN) — beside articles (max 220 chars)</span>
              <input
                value={shortBio}
                onChange={(event) => setShortBio(event.target.value)}
                placeholder="1–2 sentences…"
                aria-label="Author short bio"
              />
            </label>
            <label>
              <span>Full bio (EN) — author page</span>
              <input
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Full biography…"
                aria-label="Author bio"
              />
            </label>
            <label>
              <span>Photo URL — optional</span>
              <input
                value={avatar}
                onChange={(event) => setAvatar(event.target.value)}
                inputMode="url"
                placeholder="https://…"
                aria-label="Author photo URL"
              />
            </label>
          </>
        ) : (
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={`New ${label.toLowerCase()} name (English)`}
            aria-label={`${label} name`}
          />
        )}

        <button type="submit" className="btn-primary" disabled={busy}>
          Add {label.toLowerCase()}
        </button>
      </form>

      {items.length > 5 && (
        <input
          className="pj-search-input pj-taxonomy-filter"
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder={`Filter ${label.toLowerCase()}s…`}
          aria-label={`Filter ${label.toLowerCase()}s`}
        />
      )}

      {items.length === 0 ? (
        <div className="pj-empty">
          <strong>Nothing here yet.</strong>
          <p>Add the first {label.toLowerCase()} above.</p>
        </div>
      ) : visibleItems.length === 0 ? (
        <p className="pj-empty">No {label.toLowerCase()}s match this filter.</p>
      ) : (
        <ul className="pj-taxonomy-list">
          {visibleItems.map((item) => (
            <li key={item.id}>
              <EditableRow
                key={`${item.id}:${item.name}:${item.name_mai ?? ""}:${item.name_bho ?? ""}:${item.name_mag ?? ""}:${item.bio ?? ""}:${item.short_bio ?? ""}:${item.bio_mai ?? ""}:${item.bio_bho ?? ""}:${item.bio_mag ?? ""}:${item.short_bio_mai ?? ""}:${item.short_bio_bho ?? ""}:${item.short_bio_mag ?? ""}:${item.avatar_url ?? ""}`}
                item={item}
                isAuthors={isAuthors}
                busy={busy}
                confirming={confirming === item.id}
                onAskDelete={() => setConfirming(item.id)}
                onCancelDelete={() => setConfirming(null)}
                onDelete={() => void remove(item)}
                onSave={(
                  nextName,
                  nextBio,
                  nextShortBio,
                  nextAvatar,
                  localized
                ) =>
                  void updateItem(
                    item.id,
                    nextName,
                    nextBio,
                    nextShortBio,
                    nextAvatar,
                    localized
                  )
                }
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function authorInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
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
  onSave: (
    name: string,
    bio: string,
    shortBio: string,
    avatar: string,
    localized: LocalizedFields
  ) => void;
}) {
  const [nameDraft, setNameDraft] = useState(item.name);
  const [bioDraft, setBioDraft] = useState(item.bio ?? "");
  const [shortBioDraft, setShortBioDraft] = useState(item.short_bio ?? "");
  const [avatarDraft, setAvatarDraft] = useState(item.avatar_url ?? "");

  const [localized, setLocalized] = useState<LocalizedFields>({
    name_mai: item.name_mai ?? "",
    name_bho: item.name_bho ?? "",
    name_mag: item.name_mag ?? "",
    bio_mai: item.bio_mai ?? "",
    bio_bho: item.bio_bho ?? "",
    bio_mag: item.bio_mag ?? "",
    short_bio_mai: item.short_bio_mai ?? "",
    short_bio_bho: item.short_bio_bho ?? "",
    short_bio_mag: item.short_bio_mag ?? "",
  });

  const localizedDirty =
    localized.name_mai.trim() !== (item.name_mai ?? "") ||
    localized.name_bho.trim() !== (item.name_bho ?? "") ||
    localized.name_mag.trim() !== (item.name_mag ?? "") ||
    localized.bio_mai.trim() !== (item.bio_mai ?? "") ||
    localized.bio_bho.trim() !== (item.bio_bho ?? "") ||
    localized.bio_mag.trim() !== (item.bio_mag ?? "") ||
    localized.short_bio_mai.trim() !== (item.short_bio_mai ?? "") ||
    localized.short_bio_bho.trim() !== (item.short_bio_bho ?? "") ||
    localized.short_bio_mag.trim() !== (item.short_bio_mag ?? "");

  const nameDirty = nameDraft.trim() !== item.name;
  const bioDirty = isAuthors && bioDraft.trim() !== (item.bio ?? "");
  const shortBioDirty =
    isAuthors && shortBioDraft.trim() !== (item.short_bio ?? "");
  const avatarDirty =
    isAuthors && avatarDraft.trim() !== (item.avatar_url ?? "");

  const shortStatus = !isAuthors
    ? null
    : (item.short_bio ?? (item.bio ? "No short bio yet" : "No bio yet"));
  const shortMissing = isAuthors && !item.short_bio;

  function resetDrafts() {
    setNameDraft(item.name);
    setBioDraft(item.bio ?? "");
    setShortBioDraft(item.short_bio ?? "");
    setAvatarDraft(item.avatar_url ?? "");
    setLocalized({
      name_mai: item.name_mai ?? "",
      name_bho: item.name_bho ?? "",
      name_mag: item.name_mag ?? "",
      bio_mai: item.bio_mai ?? "",
      bio_bho: item.bio_bho ?? "",
      bio_mag: item.bio_mag ?? "",
      short_bio_mai: item.short_bio_mai ?? "",
      short_bio_bho: item.short_bio_bho ?? "",
      short_bio_mag: item.short_bio_mag ?? "",
    });
  }

  return (
    <details
      className={`pj-taxonomy-row${isAuthors ? " pj-taxonomy-row--authors" : ""}`}
    >
      <summary>
        {isAuthors && (
          <span className="pj-tax-avatar" aria-hidden="true">
            {item.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.avatar_url} alt="" />
            ) : (
              <span>{authorInitials(item.name)}</span>
            )}
          </span>
        )}
        <span className="pj-taxonomy-identity">
          <strong>{item.name}</strong>
          {isAuthors && shortStatus && (
            <small className={shortMissing ? "pj-tax-missing" : undefined}>
              {shortStatus}
            </small>
          )}
          {!isAuthors && item.slug && (
            <small>/journal/category/{item.slug}</small>
          )}
        </span>
        <span className="pj-taxonomy-count">
          {item.usage} article{item.usage === 1 ? "" : "s"}
        </span>
        <span className="pj-taxonomy-edit-label" aria-hidden="true">
          Edit{" "}
          <svg
            className="chev"
            viewBox="0 0 12 12"
            width="10"
            height="10"
            aria-hidden="true"
          >
            <path
              d="M2.5 4.5 6 8l3.5-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </summary>

      <div className="pj-taxonomy-edit">
        <div className="pj-taxonomy-fields">
          <label>
            <span>{isAuthors ? "Author name" : "Section name (English)"}</span>
            <input
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              aria-label={`${isAuthors ? "Author" : "Section"} name`}
            />
          </label>

          {!isAuthors && (
            <div className="pj-taxonomy-i18n-group">
              {NON_EN_LOCALES.map(({ code, label }) => {
                const key = `name_${code}` as keyof LocalizedFields;
                return (
                  <label key={code}>
                    <span>Section name — {label}</span>
                    <input
                      lang={code}
                      value={localized[key]}
                      placeholder={`${label} name…`}
                      onChange={(event) =>
                        setLocalized((prev) => ({
                          ...prev,
                          [key]: event.target.value,
                        }))
                      }
                    />
                  </label>
                );
              })}
            </div>
          )}

          {isAuthors && (
            <>
              <label>
                <span>
                  Short bio (EN) — beside articles ({shortBioDraft.trim().length}/220)
                </span>
                <input
                  value={shortBioDraft}
                  placeholder="1–2 sentences…"
                  onChange={(event) => setShortBioDraft(event.target.value)}
                  aria-label="Author short bio"
                />
              </label>
              <label>
                <span>Full biography (EN) — author page</span>
                <input
                  value={bioDraft}
                  placeholder="Bio…"
                  onChange={(event) => setBioDraft(event.target.value)}
                  aria-label="Author bio"
                />
              </label>

              <div className="pj-taxonomy-i18n-group">
                {NON_EN_LOCALES.map(({ code, label }) => {
                  const shortKey = `short_bio_${code}` as keyof LocalizedFields;
                  const fullKey = `bio_${code}` as keyof LocalizedFields;
                  return (
                    <div key={code} className="pj-taxonomy-i18n-locale">
                      <p className="pj-taxonomy-i18n-heading">{label}</p>
                      <label>
                        <span>Short bio ({code.toUpperCase()})</span>
                        <input
                          lang={code}
                          value={localized[shortKey]}
                          placeholder="1–2 sentences…"
                          onChange={(event) =>
                            setLocalized((prev) => ({
                              ...prev,
                              [shortKey]: event.target.value,
                            }))
                          }
                        />
                      </label>
                      <label>
                        <span>Full biography ({code.toUpperCase()})</span>
                        <input
                          lang={code}
                          value={localized[fullKey]}
                          placeholder="Full bio…"
                          onChange={(event) =>
                            setLocalized((prev) => ({
                              ...prev,
                              [fullKey]: event.target.value,
                            }))
                          }
                        />
                      </label>
                    </div>
                  );
                })}
              </div>

              <label>
                <span>Photo URL — optional</span>
                {avatarDraft.trim() && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    className="pj-tax-avatar-preview"
                    src={avatarDraft.trim()}
                    alt=""
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                )}
                <input
                  value={avatarDraft}
                  placeholder="https://…"
                  inputMode="url"
                  onChange={(event) => setAvatarDraft(event.target.value)}
                  aria-label="Author photo URL"
                />
              </label>
            </>
          )}
        </div>

        {isAuthors && item.slug && (
          <p className="pj-tax-slug">Public page: /authors/{item.slug}</p>
        )}

        <div className="pj-taxonomy-side">
          {(nameDirty ||
            bioDirty ||
            shortBioDirty ||
            avatarDirty ||
            localizedDirty) && (
            <>
              <button
                type="button"
                className="btn-primary"
                disabled={busy}
                onClick={() =>
                  onSave(
                    nameDraft,
                    bioDraft,
                    shortBioDraft,
                    avatarDraft,
                    localized
                  )
                }
              >
                Save changes
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={resetDrafts}
              >
                Discard edits
              </button>
            </>
          )}

          {item.usage > 0 && (
            <p className="pj-taxonomy-note">
              Credited on {item.usage} article{item.usage === 1 ? "" : "s"} -
              reassign those before removing.
            </p>
          )}
          {confirming ? (
            <>
              <button
                type="button"
                className="btn-danger"
                onClick={onDelete}
                disabled={busy}
              >
                Confirm removal
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={onCancelDelete}
              >
                Keep
              </button>
            </>
          ) : (
            <button
              type="button"
              className="pj-chip-btn danger-ghost"
              onClick={onAskDelete}
              disabled={busy}
            >
              Remove {isAuthors ? "author" : "section"}…
            </button>
          )}
        </div>
      </div>
    </details>
  );
}
