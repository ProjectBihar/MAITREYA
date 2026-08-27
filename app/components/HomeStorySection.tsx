import type { ArticleWithData } from "../../lib/types";
import type { StoryResult } from "../../lib/stories";
import HomeStoryFeed from "./HomeStoryFeed";

export default async function HomeStorySection({
  gridPromise,
  leadRowPromise,
}: {
  gridPromise: Promise<StoryResult>;
  leadRowPromise: Promise<ArticleWithData | null>;
}) {
  const [{ stories, total }, leadRow] = await Promise.all([
    gridPromise,
    leadRowPromise,
  ]);

  return (
    <HomeStoryFeed
      initialStories={stories}
      total={total}
      excludeArticleId={leadRow?.id}
    />
  );
}
