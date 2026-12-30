import type { StoryCard } from "../../lib/types";
import { t, type Locale } from "../../lib/i18n";
import HomeMoreIsland from "./HomeMoreIsland";
import StoryCardComponent from "./StoryCard";
import EditorPicks from "./EditorPicks";

const HOME_PREFETCH_COUNT = 3;

export default function HomeStoryFeed({
  initialStories,
  total,
  excludeArticleId,
  editorPicks,
  locale = "en",
}: {
  initialStories: StoryCard[];
  total: number;
  excludeArticleId?: string;
  editorPicks: StoryCard[];
  locale?: Locale;
}) {
  if (initialStories.length === 0) {
    return (
      <p className="publication-width pj-empty home-empty">
        {t(locale, "home.empty")}
      </p>
    );
  }

  const hasMore = initialStories.length < total;

  const gridExclusions = [excludeArticleId].filter(
    (id): id is string => Boolean(id)
  );
  const showEditorPicks = editorPicks.length >= 3;
  const openingStories = showEditorPicks ? initialStories.slice(0, 6) : initialStories;
  const remainingStories = showEditorPicks ? initialStories.slice(6) : [];

  if (!showEditorPicks) {
    return (
      <div className="story-grid publication-width home-story-grid">
        {initialStories.map((story, index) => (
          <StoryCardComponent
            key={story.id}
            story={story}
            variant="home"
            prefetch={index < HOME_PREFETCH_COUNT}
            locale={locale}
          />
        ))}
        {hasMore && (
          <HomeMoreIsland
            initialCount={initialStories.length}
            total={total}
            excludeArticleIds={gridExclusions}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <div className="story-grid publication-width home-story-grid">
        {openingStories.map((story, index) => (
          <StoryCardComponent
            key={story.id}
            story={story}
            variant="home"
            prefetch={index < HOME_PREFETCH_COUNT}
            locale={locale}
          />
        ))}
      </div>

      {showEditorPicks && <EditorPicks stories={editorPicks} />}

      <div className="story-grid publication-width home-story-grid home-story-grid--after-picks">
        {remainingStories.map((story, index) => (
          <StoryCardComponent
            key={story.id}
            story={story}
            variant="home"
            prefetch={openingStories.length + index < HOME_PREFETCH_COUNT}
            locale={locale}
          />
        ))}
        {hasMore && (
          <HomeMoreIsland
            initialCount={initialStories.length}
            total={total}
            excludeArticleIds={gridExclusions}
          />
        )}
      </div>
    </>
  );
}
