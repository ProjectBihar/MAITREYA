import type { ArticleWithData, StoryCard } from "../../lib/types";
import type { StoryResult } from "../../lib/stories";
import type { Locale } from "../../lib/i18n/config";
import HomeStoryFeed from "./HomeStoryFeed";

export default async function HomeStorySection({
  gridPromise,
  leadRowPromise,
  editorPicksPromise,
  locale = "en",
}: {
  gridPromise: Promise<StoryResult>;
  leadRowPromise: Promise<ArticleWithData | null>;
  editorPicksPromise: Promise<StoryCard[]>;
  locale?: Locale;
}) {
  const [{ stories, total }, leadRow, editorPicks] = await Promise.all([
    gridPromise,
    leadRowPromise,
    editorPicksPromise,
  ]);

  return (
    <HomeStoryFeed
      initialStories={stories}
      total={total}
      excludeArticleId={leadRow?.id}
      editorPicks={editorPicks.filter((story) => story.id !== leadRow?.id)}
      locale={locale}
    />
  );
}
