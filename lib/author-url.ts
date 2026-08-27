import { slugify } from "./slug";

/** Public author path segment — prefers stored slug, falls back to slugified name. */
export function authorPublicSlug(author: {
  slug?: string | null;
  name: string;
}): string {
  const stored = author.slug?.trim();
  if (stored) return slugify(stored);

  return slugify(author.name);
}

export function authorPublicPath(author: {
  slug?: string | null;
  name: string;
}): string {
  return `/authors/${authorPublicSlug(author)}`;
}
