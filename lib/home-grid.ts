import { createPublicClient } from "./supabase/public";
import { fetchStoryCards } from "./stories";

const PER_PAGE = 12;

export async function fetchHomeStoryGrid(excludeArticleId?: string) {
  const supabase = createPublicClient();

  return fetchStoryCards({
    supabase,
    page: 1,
    perPage: PER_PAGE,
    excludeArticleId,
  });
}
