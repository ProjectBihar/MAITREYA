import Link from "next/link";
import { authorPublicPath } from "./author-url";
import { localizedAuthorBio, localizedAuthorShortBio, type PublicAuthor } from "./authors";
import { t, type Locale } from "./i18n";

export function truncateBio(text: string, max = 180): string {
  const clean = text.trim().replace(/\s+/g, " ");
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max);
  const lastSpace = slice.lastIndexOf(" ");
  return (lastSpace > 80 ? slice.slice(0, lastSpace) : slice).trimEnd() + "...";
}

/**
 * Rail blurb (Noema-style): prefer the localized short_bio (falling back to
 * English short_bio, then localized full bio, then English full bio).
 */
export function getRailBio(
  author: PublicAuthor,
  locale: Locale = "en"
): { text: string; truncated: boolean } {
  const short = localizedAuthorShortBio(author, locale);
  if (short) return { text: short, truncated: false };
  const full = localizedAuthorBio(author, locale) ?? "";
  if (!full) return { text: "", truncated: false };
  if (full.length <= 180) return { text: full, truncated: false };
  return { text: truncateBio(full), truncated: true };
}

export function AuthorBioText({
  author,
  bioText,
  truncated = false,
  locale = "en",
}: {
  author: PublicAuthor;
  bioText: string;
  truncated?: boolean;
  locale?: Locale;
}) {
  const href = authorPublicPath(author);
  const name = author.name;

  const moreLink = truncated ? (
    <>
      {" "}
      <Link href={href}>{t(locale, "article.readMore")}</Link>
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
