import { createPublicClient } from "./supabase/public";
import { fetchStoryCards } from "./stories";
import type { Locale } from "./i18n/config";

const PER_PAGE = 12;

export async function fetchHomeStoryGrid(
  excludeArticleIds: string[] = [],
  locale: Locale = "en"
) {
  const supabase = createPublicClient();

  return fetchStoryCards({
    supabase,
    page: 1,
    perPage: PER_PAGE,
    excludeArticleIds,
    locale,
  });
}
