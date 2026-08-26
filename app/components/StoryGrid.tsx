import Link from "next/link";
import Image from "next/image";
import { authorPublicPath } from "../../lib/author-url";
import type { StoryCard } from "../../lib/types";

function formatDate(value: string | null): string {
  if (!value) return "";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Shared story grid used by the archive, section pages and
 * author pages — one presentation, everywhere (D-13 spirit).
 */
export default function StoryGrid({
  stories,
  emptyMessage = "Nothing published here yet.",
}: {
  stories: StoryCard[];
  emptyMessage?: string;
}) {
  if (stories.length === 0) {
    return <p className="pj-empty">{emptyMessage}</p>;
  }

  return (
    <div className="story-grid">
      {stories.map((story) => {
        const authorHref = story.authorName
          ? authorPublicPath({
              slug: story.authorSlug,
              name: story.authorName,
            })
          : null;

        return (
          <article className="story" key={story.id}>
            <Link
              href={`/journal/${story.slug}`}
              className="story-art"
              aria-label={`Read ${story.title}`}
            >
              {story.coverImageUrl && (
                <Image
                  src={story.coverImageUrl}
                  alt={story.title}
                  fill
                  sizes="(max-width: 700px) 100vw, (max-width: 1100px) 33vw, 380px"
                  style={{ objectFit: "cover" }}
                />
              )}
            </Link>

            <div className="story-meta">
              {story.categoryName && <span>{story.categoryName.toUpperCase()}</span>}
            </div>

            <h2>
              <Link href={`/journal/${story.slug}`}>{story.title}</Link>
            </h2>

            {story.subtitle && (
              <p className="story-standfirst">{story.subtitle}</p>
            )}

            <p className="story-author">
              {authorHref ? (
                <Link href={authorHref}>{story.authorName}</Link>
              ) : (
                (story.authorName ?? "")
              )}{" "}
              {formatDate(story.published_at) && (
                <time>{formatDate(story.published_at)}</time>
              )}
            </p>
          </article>
        );
      })}
    </div>
  );
}
