import Link from "next/link";
import { authorPublicPath } from "./author-url";
import type { PublicAuthor } from "./authors";

export function truncateBio(text: string, max = 180): string {
  const clean = text.trim().replace(/\s+/g, " ");
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max);
  const lastSpace = slice.lastIndexOf(" ");
  return (lastSpace > 80 ? slice.slice(0, lastSpace) : slice).trimEnd() + "...";
}

/**
 * Rail blurb (Noema-style): prefer the editor-written `short_bio`;
 * fall back to a truncated full bio so older authors don't break.
 * Full `bio` stays on /authors/[slug].
 */
export function getRailBio(author: PublicAuthor): { text: string; truncated: boolean } {
  const short = author.short_bio?.trim();
  if (short) return { text: short, truncated: false };
  const full = author.bio?.trim() ?? "";
  if (!full) return { text: "", truncated: false };
  if (full.length <= 180) return { text: full, truncated: false };
  return { text: truncateBio(full), truncated: true };
}

export function AuthorBioText({
  author,
  bioText,
  truncated = false,
}: {
  author: PublicAuthor;
  bioText: string;
  truncated?: boolean;
}) {
  const href = authorPublicPath(author);
  const name = author.name;

  const moreLink = truncated ? (
    <>
      {" "}
      <Link href={href}>Read more {"\u2192"}</Link>
    </>
  ) : null;

  if (bioText.toLowerCase().startsWith(name.toLowerCase())) {
    const rest = bioText.slice(name.length);

    return (
      <p className="article-author-bio-text">
        <Link href={href}>{name}</Link>
        {rest}
        {moreLink}
      </p>
    );
  }

  return (
    <p className="article-author-bio-text">
      {bioText}
      {moreLink}
    </p>
  );
}
