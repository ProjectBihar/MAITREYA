import Image from "next/image";
import PrefetchOnHoverLink from "./PrefetchOnHoverLink";
import { authorPublicPath } from "../../lib/author-url";
import { slugify } from "../../lib/slug";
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
 * `variant="home"` trims subtitle and date on the homepage grid only.
 */
export default function StoryCard({
  story,
  variant = "default",
  prefetch = true,
}: {
  story: StoryCardData;
  variant?: "default" | "home";
  prefetch?: boolean;
}) {
  const isHome = variant === "home";
  const authorHref = story.authorName
    ? authorPublicPath({
        slug: story.authorSlug ?? slugify(story.authorName),
        name: story.authorName,
      })
    : null;

  const articleHref = `/journal/${story.slug}`;

  return (
    <article className="story">
      <PrefetchOnHoverLink
        href={articleHref}
        className="story-card-hit"
        prefetch={prefetch}
      >
        <div className="story-art">
          {story.coverImageUrl && (
            <Image
              src={story.coverImageUrl}
              alt=""
              fill
              sizes="(max-width: 700px) 100vw, (max-width: 1100px) 33vw, 380px"
              loading="lazy"
              fetchPriority="low"
              style={{ objectFit: "cover" }}
            />
          )}
        </div>

        <div className="story-meta">
          {story.categoryName && <span>{story.categoryName.toUpperCase()}</span>}
        </div>

        <h2>{story.title}</h2>

        {!isHome && story.subtitle && (
          <p className="story-standfirst">{story.subtitle}</p>
        )}
      </PrefetchOnHoverLink>

      <p className="story-author">
        {authorHref ? (
          <PrefetchOnHoverLink
            href={authorHref}
            prefetch={isHome ? false : prefetch}
          >
            {story.authorName}
          </PrefetchOnHoverLink>
        ) : (
          (story.authorName ?? "")
        )}
        {!isHome && formatDate(story.published_at) && (
          <>
            {" "}
            <time dateTime={story.published_at ?? undefined}>
              {formatDate(story.published_at)}
            </time>
          </>
        )}
      </p>
    </article>
  );
}
