import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify } from "./slug";

type AppSupabase = SupabaseClient;

export type PublicAuthor = {
  id: string;
  name: string;
  bio: string | null;
  short_bio: string | null;
  avatar_url: string | null;
  slug: string | null;
};

function rowToAuthor(row: Record<string, unknown>): PublicAuthor {
  return {
    id: String(row.id),
    name: String(row.name),
    bio: (row.bio as string | null) ?? null,
    short_bio: (row.short_bio as string | null) ?? null,
    avatar_url: (row.avatar_url as string | null) ?? null,
    slug: (row.slug as string | null) ?? null,
  };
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

  const { data: bySlug, error: bySlugError } = await supabase
    .from("authors")
    .select("id, name, bio, short_bio, avatar_url, slug")
    .eq("slug", decoded)
    .maybeSingle();

  if (bySlugError) throw bySlugError;

  if (bySlug) {
    return rowToAuthor(bySlug as Record<string, unknown>);
  }

  if (normalized !== decoded) {
    const { data: byNormalized, error: normalizedError } = await supabase
      .from("authors")
      .select("id, name, bio, short_bio, avatar_url, slug")
      .eq("slug", normalized)
      .maybeSingle();

    if (normalizedError) throw normalizedError;

    if (byNormalized) {
      return rowToAuthor(byNormalized as Record<string, unknown>);
    }
  }

  const { data: authors, error: fallbackError } = await supabase
    .from("authors")
    .select("id, name, bio, short_bio, avatar_url, slug")
    .limit(200);

  if (fallbackError) throw fallbackError;

  const match = ((authors ?? []) as Array<Record<string, unknown>>).find(
    (author) => matchesPublicSlug(author, decoded)
  );

  return match ? rowToAuthor(match) : null;
}

export async function getAuthorById(
  supabase: AppSupabase,
  authorId: string
): Promise<PublicAuthor | null> {
  const { data, error } = await supabase
    .from("authors")
    .select("id, name, bio, short_bio, avatar_url, slug")
    .eq("id", authorId)
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    return null;
  }

  return rowToAuthor(data as Record<string, unknown>);
}
