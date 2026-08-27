import Link from "next/link";
import Image from "next/image";
import { authorPublicPath } from "../../lib/author-url";
import type { StoryCard as StoryCardData } from "../../lib/types";

function formatDate(value: string | null): string {
  if (!value) return "";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Single story card — one primary link per card (Phase D2).
 */
export default function StoryCard({ story }: { story: StoryCardData }) {
  const authorHref = story.authorName
    ? authorPublicPath({
        slug: story.authorSlug,
        name: story.authorName,
      })
    : null;

  const articleHref = `/journal/${story.slug}`;

  return (
    <article className="story">
      <Link href={articleHref} className="story-card-hit">
        <div className="story-art">
          {story.coverImageUrl && (
            <Image
              src={story.coverImageUrl}
              alt=""
              fill
              sizes="(max-width: 700px) 100vw, (max-width: 1100px) 33vw, 380px"
              style={{ objectFit: "cover" }}
            />
          )}
        </div>

        <div className="story-meta">
          {story.categoryName && <span>{story.categoryName.toUpperCase()}</span>}
        </div>

        <h2>{story.title}</h2>

        {story.subtitle && (
          <p className="story-standfirst">{story.subtitle}</p>
        )}
      </Link>

      <p className="story-author">
        {authorHref ? (
          <Link href={authorHref}>{story.authorName}</Link>
        ) : (
          (story.authorName ?? "")
        )}{" "}
        {formatDate(story.published_at) && (
          <time dateTime={story.published_at ?? undefined}>
            {formatDate(story.published_at)}
          </time>
        )}
      </p>
    </article>
  );
}
