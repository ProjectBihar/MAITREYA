"use client";

import { useState } from "react";
import type { StoryCard } from "../../lib/types";
import StoryCardComponent from "./StoryCard";

export default function HomeStoryFeed({
  initialStories,
  total,
  excludeArticleId,
}: {
  initialStories: StoryCard[];
  total: number;
  excludeArticleId?: string;
}) {
  const [stories, setStories] = useState(initialStories);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasMore = stories.length < total;

  async function loadMore() {
    if (loading || !hasMore) return;

    setLoading(true);
    setError(null);

    try {
      const nextPage = page + 1;
      const excludeQuery = excludeArticleId
        ? `&exclude=${encodeURIComponent(excludeArticleId)}`
        : "";
      const response = await fetch(
        `/api/home-articles?page=${nextPage}${excludeQuery}`
      );

      if (!response.ok) {
        throw new Error("Could not load more stories.");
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
          : "Could not load more stories."
      );
    } finally {
      setLoading(false);
    }
  }

  if (stories.length === 0) {
    return (
      <p className="publication-width pj-empty home-empty">
        Nothing published yet.
      </p>
    );
  }

  return (
    <>
      <div className="story-grid publication-width home-story-grid">
        {stories.map((story) => (
          <StoryCardComponent key={story.id} story={story} variant="home" />
        ))}
      </div>

      {hasMore && (
        <section className="home-more-cta publication-width">
          <button
            type="button"
            className="home-archive-link"
            onClick={() => void loadMore()}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? "Loading…" : "MORE"}
          </button>
          {error && (
            <p className="home-more-error" role="status">
              {error}
            </p>
          )}
        </section>
      )}
    </>
  );
}
