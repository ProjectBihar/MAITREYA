import type { ArticleWithData, StoryCard } from "../../lib/types";

/** Map hydrated homepage rows to the shared StoryCard shape. */
export function articleToStoryCard(article: ArticleWithData): StoryCard {
  return {
    id: article.id,
    title: article.title,
    subtitle: article.subtitle,
    slug: article.slug,
    published_at: article.published_at,
    coverImageUrl: article.coverImageUrl,
    authorName: article.authorName,
    authorSlug: article.authorSlug,
    categoryName: article.categoryName,
  };
}
