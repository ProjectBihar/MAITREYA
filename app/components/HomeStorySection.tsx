import type { ArticleWithData } from "../../lib/types";
import { fetchStoryCards } from "../../lib/stories";
import { createPublicClient } from "../../lib/supabase/public";
import HomeStoryFeed from "./HomeStoryFeed";

const PER_PAGE = 12;

export default async function HomeStorySection({
  leadPromise,
}: {
  leadPromise: Promise<ArticleWithData | null>;
}) {
  const leadArticle = await leadPromise;
  const supabase = createPublicClient();

  const { stories, total } = await fetchStoryCards({
    supabase,
    page: 1,
    perPage: PER_PAGE,
    excludeArticleId: leadArticle?.id,
  });

  return (
    <HomeStoryFeed
      initialStories={stories}
      total={total}
      excludeArticleId={leadArticle?.id}
    />
  );
}
