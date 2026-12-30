"use client";

import { useState } from "react";
import type { StoryCard } from "../../lib/types";
import { useLocale } from "./LocaleProvider";
import StoryCardComponent from "./StoryCard";

const HOME_PREFETCH_COUNT = 3;

export default function HomeMoreIsland({
  initialCount,
  total,
  excludeArticleIds,
}: {
  initialCount: number;
  total: number;
  excludeArticleIds: string[];
}) {
  const { locale, tr } = useLocale();
  const [stories, setStories] = useState<StoryCard[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loaded = initialCount + stories.length;
  const hasMore = loaded < total;

  async function loadMore() {
    if (loading || !hasMore) return;

    setLoading(true);
    setError(null);

    try {
      const nextPage = page + 1;
      const excludeQuery = excludeArticleIds.length
        ? `&exclude=${encodeURIComponent(excludeArticleIds.join(","))}`
        : "";
      const response = await fetch(
        `/api/home-articles?page=${nextPage}&lang=${encodeURIComponent(locale)}${excludeQuery}`
      );

      if (!response.ok) {
        throw new Error(tr("home.loadMoreError"));
      }

      const data = (await response.json()) as {
        stories: StoryCard[];
      };

      setStories((current) => {
        const seen = new Set(current.map((story) => story.id));
        const appended = data.stories.filter((story) => !seen.has(story.id));
        return [...current, ...appended];
      });
      setPage(nextPage);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : tr("home.loadMoreError")
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="home-more-island">
      {stories.map((story, index) => (
        <StoryCardComponent
          key={story.id}
          story={story}
          variant="home"
          prefetch={initialCount + index < HOME_PREFETCH_COUNT}
          locale={locale}
        />
      ))}

      {hasMore && (
        <section className="home-more-cta">
          <button
            type="button"
            className="home-archive-link"
            onClick={() => void loadMore()}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? tr("home.loading") : tr("home.more")}
          </button>
          {error && (
            <p className="home-more-error" role="status">
              {error}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
