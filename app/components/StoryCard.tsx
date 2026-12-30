import Image from "next/image";
import PrefetchOnHoverLink from "./PrefetchOnHoverLink";
import { authorPublicPath } from "../../lib/author-url";
import { slugify } from "../../lib/slug";
import { formatDate, type Locale } from "../../lib/i18n";
import type { StoryCard as StoryCardData } from "../../lib/types";

export default function StoryCard({
  story,
  variant = "default",
  prefetch = true,
  locale = "en",
}: {
  story: StoryCardData;
  variant?: "default" | "home";
  prefetch?: boolean;
  locale?: Locale;
}) {
  const isHome = variant === "home";
  const authorHref = story.authorName
    ? authorPublicPath({
        slug: story.authorSlug ?? slugify(story.authorName),
        name: story.authorName,
      })
    : null;

  const articleHref = `/journal/${story.slug}`;
  const formattedDate = formatDate(story.published_at, locale, "short");
  const contentLang = story.contentLocale ?? locale;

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

        <h2 lang={contentLang}>{story.title}</h2>

        {!isHome && story.subtitle && (
          <p className="story-standfirst" lang={contentLang}>
            {story.subtitle}
          </p>
        )}
      </PrefetchOnHoverLink>

      <p className="story-author">
        {authorHref ? (
          <PrefetchOnHoverLink href={authorHref} prefetch={false}>
            {story.authorName}
          </PrefetchOnHoverLink>
        ) : (
          (story.authorName ?? "")
        )}
        {!isHome && formattedDate && (
          <>
            {" "}
            <time dateTime={story.published_at ?? undefined}>
              {formattedDate}
            </time>
          </>
        )}
      </p>
    </article>
  );
}
