import type { StoryCard } from "../../lib/types";
import StoryCardComponent from "./StoryCard";

/**
 * Shared story grid used by the archive, section pages and
 * author pages — one presentation, everywhere (D-13 / C5).
 */
export default function StoryGrid({
  stories,
  emptyMessage = "Nothing published here yet.",
  className = "",
  variant = "default",
  prefetchCount,
}: {
  stories: StoryCard[];
  emptyMessage?: string;
  className?: string;
  variant?: "default" | "home";
  /** When set, only the first N cards prefetch the article route. */
  prefetchCount?: number;
}) {
  if (stories.length === 0) {
    return <p className="pj-empty">{emptyMessage}</p>;
  }

  return (
    <div className={`story-grid ${className}`.trim()}>
      {stories.map((story, index) => (
        <StoryCardComponent
          key={story.id}
          story={story}
          variant={variant}
          prefetch={prefetchCount == null || index < prefetchCount}
        />
      ))}
    </div>
  );
}
