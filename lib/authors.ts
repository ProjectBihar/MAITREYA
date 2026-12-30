import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify } from "./slug";
import { pickLocalizedField, type Locale } from "./i18n";
import { isMissingColumn } from "./supabase/missing-column";

type AppSupabase = SupabaseClient;

export type PublicAuthor = {
  id: string;
  name: string;
  bio: string | null;
  short_bio: string | null;
  bio_mai?: string | null;
  bio_bho?: string | null;
  bio_mag?: string | null;
  short_bio_mai?: string | null;
  short_bio_bho?: string | null;
  short_bio_mag?: string | null;
  avatar_url: string | null;
  slug: string | null;
};

const AUTHOR_SELECT =
  "id, name, bio, short_bio, bio_mai, bio_bho, bio_mag, short_bio_mai, short_bio_bho, short_bio_mag, avatar_url, slug";
const AUTHOR_SELECT_LEGACY = "id, name, bio, short_bio, avatar_url, slug";

function rowToAuthor(row: Record<string, unknown>): PublicAuthor {
  return {
    id: String(row.id),
    name: String(row.name),
    bio: (row.bio as string | null) ?? null,
    short_bio: (row.short_bio as string | null) ?? null,
    bio_mai: (row.bio_mai as string | null) ?? null,
    bio_bho: (row.bio_bho as string | null) ?? null,
    bio_mag: (row.bio_mag as string | null) ?? null,
    short_bio_mai: (row.short_bio_mai as string | null) ?? null,
    short_bio_bho: (row.short_bio_bho as string | null) ?? null,
    short_bio_mag: (row.short_bio_mag as string | null) ?? null,
    avatar_url: (row.avatar_url as string | null) ?? null,
    slug: (row.slug as string | null) ?? null,
  };
}

export function localizedAuthorBio(
  author: PublicAuthor | null | undefined,
  locale: Locale
): string | null {
  if (!author) return null;
  return pickLocalizedField(author as unknown as Record<string, unknown>, "bio", locale);
}

export function localizedAuthorShortBio(
  author: PublicAuthor | null | undefined,
  locale: Locale
): string | null {
  if (!author) return null;
  return pickLocalizedField(
    author as unknown as Record<string, unknown>,
    "short_bio",
    locale
  );
}

function matchesPublicSlug(author: Record<string, unknown>, publicSlug: string): boolean {
  const name = String(author.name ?? "");
  const stored = String(author.slug ?? "").trim();
  const normalizedPublic = slugify(publicSlug);

  return (
    stored === publicSlug ||
    slugify(name) === normalizedPublic ||
    slugify(name) === publicSlug ||
    (stored !== "" && slugify(stored) === normalizedPublic)
  );
}

async function selectAuthorsQuery<T>(
  run: (cols: string) => Promise<{ data: T; error: { code?: string } | null }>
): Promise<{ data: T; error: { code?: string } | null }> {
  const first = await run(AUTHOR_SELECT);
  if (isMissingColumn(first.error)) {
    return run(AUTHOR_SELECT_LEGACY);
  }
  return first;
}

/**
 * Resolve a public /authors/[slug] segment to an author row.
 * Matches stored slug, slugify(name), and slugify(stored slug) so URLs stay
 * hyphenated even when migration backfill kept spaces in the DB.
 */
export async function resolveAuthorByPublicSlug(
  supabase: AppSupabase,
  publicSlug: string
): Promise<PublicAuthor | null> {
  const decoded = decodeURIComponent(publicSlug).trim();
  const normalized = slugify(decoded);

  const bySlugRes = await selectAuthorsQuery(async (cols) =>
    supabase.from("authors").select(cols).eq("slug", decoded).maybeSingle()
  );

  if (bySlugRes.error) throw bySlugRes.error;
  if (bySlugRes.data) {
    return rowToAuthor(bySlugRes.data as unknown as Record<string, unknown>);
  }

  if (normalized !== decoded) {
    const byNormRes = await selectAuthorsQuery(async (cols) =>
      supabase.from("authors").select(cols).eq("slug", normalized).maybeSingle()
    );

    if (byNormRes.error) throw byNormRes.error;
    if (byNormRes.data) {
      return rowToAuthor(byNormRes.data as unknown as Record<string, unknown>);
    }
  }

  const allRes = await selectAuthorsQuery(async (cols) =>
    supabase.from("authors").select(cols).limit(200)
  );

  if (allRes.error) throw allRes.error;

  const match = ((allRes.data ?? []) as unknown as Array<Record<string, unknown>>).find(
    (author) => matchesPublicSlug(author, decoded)
  );

  return match ? rowToAuthor(match) : null;
}

export async function getAuthorById(
  supabase: AppSupabase,
  authorId: string
): Promise<PublicAuthor | null> {
  const res = await selectAuthorsQuery(async (cols) =>
    supabase.from("authors").select(cols).eq("id", authorId).maybeSingle()
  );

  if (res.error) throw res.error;
  if (!res.data) return null;

  return rowToAuthor(res.data as unknown as Record<string, unknown>);
}
