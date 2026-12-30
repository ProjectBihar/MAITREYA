import type { StoryCard } from "../../lib/types";
import type { Locale } from "../../lib/i18n/config";
import StoryCardComponent from "./StoryCard";

export default function StoryGrid({
  stories,
  emptyMessage = "",
  className = "",
  variant = "default",
  prefetchCount,
  locale = "en",
}: {
  stories: StoryCard[];
  emptyMessage?: string;
  className?: string;
  variant?: "default" | "home";
  prefetchCount?: number;
  locale?: Locale;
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
          locale={locale}
        />
      ))}
    </div>
  );
}
