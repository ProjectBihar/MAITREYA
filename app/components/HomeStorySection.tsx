import type { ArticleWithData } from "../../lib/types";
import type { StoryResult } from "../../lib/stories";
import type { StoryCard } from "../../lib/types";
import HomeStoryFeed from "./HomeStoryFeed";

export default async function HomeStorySection({
  gridPromise,
  leadRowPromise,
  editorPicksPromise,
}: {
  gridPromise: Promise<StoryResult>;
  leadRowPromise: Promise<ArticleWithData | null>;
  editorPicksPromise: Promise<StoryCard[]>;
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
    />
  );
}
