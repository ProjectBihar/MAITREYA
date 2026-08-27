type Rankable = {
  id: string;
  view_count?: number | null;
  published_at?: string | null;
};

/**
 * Rank published essays for the Most Read rail.
 * Prefers real view_count; when every candidate is still 0, uses recency.
 * The lead essay is never included.
 */
export function selectMostRead<T extends Rankable>(
  articles: T[],
  options: { excludeId?: string | null; limit?: number } = {}
): T[] {
  const excludeId = options.excludeId ?? null;
  const limit = options.limit ?? 3;

  const pool = articles.filter((article) => article.id !== excludeId);
  const hasViews = pool.some((article) => Number(article.view_count ?? 0) > 0);

  return [...pool]
    .sort((a, b) => {
      if (hasViews) {
        const viewDiff =
          Number(b.view_count ?? 0) - Number(a.view_count ?? 0);
        if (viewDiff !== 0) return viewDiff;
      }

      return (b.published_at ?? "").localeCompare(a.published_at ?? "");
    })
    .slice(0, limit);
}

export const ARTICLE_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

export function isValidArticleSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= 160 && ARTICLE_SLUG_RE.test(slug);
}
