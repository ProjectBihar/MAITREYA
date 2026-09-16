import { createPublicClient } from "./supabase/public";
import { fetchStoryCards } from "./stories";

// The latest published article leads. The next twelve published stories appear
// newest-first, followed by an explicit invitation to continue.
const PER_PAGE = 12;

export async function fetchHomeStoryGrid(excludeArticleIds: string[] = []) {
  const supabase = createPublicClient();

  return fetchStoryCards({
    supabase,
    page: 1,
    perPage: PER_PAGE,
    excludeArticleIds,
  });
}
