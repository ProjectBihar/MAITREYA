"use client";

import { useRef } from "react";
import type { StoryCard } from "../../lib/types";
import StoryCardComponent from "./StoryCard";

export default function EditorPicks({ stories }: { stories: StoryCard[] }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canBrowse = stories.length > 3;

  function move(direction: -1 | 1) {
    const viewport = viewportRef.current;
    if (!viewport) return;

    viewport.scrollBy({
      left: direction * Math.max(viewport.clientWidth * 0.9, 1),
      behavior: "smooth",
    });
  }

  return (
    <section className="editor-picks" aria-labelledby="editor-picks-heading">
      <div className="editor-picks-shell">
        <h2 id="editor-picks-heading">EDITOR&apos;S PICKS</h2>

        {canBrowse && (
          <button
            className="editor-picks-arrow editor-picks-arrow--previous"
            type="button"
            aria-label="Show previous Editor's Picks"
            onClick={() => move(-1)}
          >
            <span aria-hidden="true">‹</span>
          </button>
        )}

        <div
          className="editor-picks-viewport"
          ref={viewportRef}
          aria-label="Editor’s Picks"
        >
          <div className="editor-picks-track">
            {stories.map((story, index) => (
              <div className="editor-picks-card" key={story.id}>
                <StoryCardComponent
                  story={story}
                  variant="home"
                  prefetch={index < 3}
                />
              </div>
            ))}
          </div>
        </div>

        {canBrowse && (
          <button
            className="editor-picks-arrow editor-picks-arrow--next"
            type="button"
            aria-label="Show next Editor's Picks"
            onClick={() => move(1)}
          >
            <span aria-hidden="true">›</span>
          </button>
        )}
      </div>
    </section>
  );
}
