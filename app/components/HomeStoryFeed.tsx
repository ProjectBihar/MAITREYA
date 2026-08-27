import type { StoryCard } from "../../lib/types";
import HomeMoreIsland from "./HomeMoreIsland";
import StoryCardComponent from "./StoryCard";

const HOME_PREFETCH_COUNT = 3;

export default function HomeStoryFeed({
  initialStories,
  total,
  excludeArticleId,
}: {
  initialStories: StoryCard[];
  total: number;
  excludeArticleId?: string;
}) {
  if (initialStories.length === 0) {
    return (
      <p className="publication-width pj-empty home-empty">
        Nothing published yet.
      </p>
    );
  }

  const hasMore = initialStories.length < total;

  return (
    <div className="story-grid publication-width home-story-grid">
      {initialStories.map((story, index) => (
        <StoryCardComponent
          key={story.id}
          story={story}
          variant="home"
          prefetch={index < HOME_PREFETCH_COUNT}
        />
      ))}
      {hasMore && (
        <HomeMoreIsland
          initialCount={initialStories.length}
          total={total}
          excludeArticleId={excludeArticleId}
        />
      )}
    </div>
  );
}
