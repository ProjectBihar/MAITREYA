"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { StoryCard } from "../../lib/types";
import { useLocale } from "./LocaleProvider";
import StoryCardComponent from "./StoryCard";

const VISIBLE_CARDS = 3;
const BUFFER_CARDS = VISIBLE_CARDS * 2;
const CARD_GAP = 20;

export default function EditorPicks({ stories }: { stories: StoryCard[] }) {
  const { locale, tr } = useLocale();
  const canBrowse = stories.length > VISIBLE_CARDS;
  const firstRealIndex = canBrowse ? BUFFER_CARDS : 0;
  const collectionKey = stories.map((story) => story.id).join(",");
  const viewportRef = useRef<HTMLDivElement>(null);
  const [slideIndex, setSlideIndex] = useState(firstRealIndex);
  const [slideStep, setSlideStep] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const trackStories = useMemo(
    () =>
      canBrowse
        ? [
            ...Array.from(
              { length: BUFFER_CARDS },
              (_, index) =>
                stories[(stories.length - BUFFER_CARDS + index + stories.length) % stories.length]
            ),
            ...stories,
            ...Array.from(
              { length: BUFFER_CARDS },
              (_, index) => stories[index % stories.length]
            ),
          ]
        : stories,
    [canBrowse, stories]
  );

  useEffect(() => {
    setSlideIndex(firstRealIndex);
    setIsTransitioning(false);
  }, [collectionKey, firstRealIndex]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const updateStep = () => {
      setSlideStep((viewport.clientWidth + CARD_GAP) / VISIBLE_CARDS);
    };

    updateStep();
    const observer = new ResizeObserver(updateStep);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  function move(direction: -1 | 1) {
    if (!canBrowse || isTransitioning || slideStep === 0) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSlideIndex(
        (current) =>
          firstRealIndex +
          ((current - firstRealIndex + direction * VISIBLE_CARDS + stories.length) %
            stories.length)
      );
      return;
    }

    setIsTransitioning(true);
    setSlideIndex((current) => current + direction * VISIBLE_CARDS);
  }

  function settleLoop() {
    setIsTransitioning(false);
    setSlideIndex((current) => {
      if (current >= stories.length + firstRealIndex) return current - stories.length;
      if (current < firstRealIndex) return current + stories.length;
      return current;
    });
  }

  return (
    <section className="editor-picks" aria-labelledby="editor-picks-heading">
      <div className="editor-picks-shell">
        <h2 id="editor-picks-heading">{tr("home.editorPicks")}</h2>

        <div className="editor-picks-desktop" aria-label={tr("home.editorPicks")}>
          {canBrowse && (
            <button
              className="editor-picks-arrow editor-picks-arrow--previous"
              type="button"
              aria-label={tr("home.prevPicksAria")}
              onClick={() => move(-1)}
              disabled={isTransitioning || slideStep === 0}
            >
              <span aria-hidden="true"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
            </button>
          )}

          <div className="editor-picks-viewport" ref={viewportRef}>
            <div
              className={`editor-picks-track${isTransitioning ? " is-transitioning" : ""}`}
              style={{ transform: `translate3d(-${slideIndex * slideStep}px, 0, 0)` }}
              onTransitionEnd={(event) => {
                if (
                  event.target === event.currentTarget &&
                  event.propertyName === "transform"
                ) {
                  settleLoop();
                }
              }}
            >
              {trackStories.map((story, index) => {
                const isVisible =
                  index >= slideIndex && index < slideIndex + VISIBLE_CARDS;

                return (
                  <div
                    className="editor-picks-card"
                    key={`${story.id}-${index}`}
                    aria-hidden={!isVisible || undefined}
                    inert={!isVisible || undefined}
                  >
                    <StoryCardComponent
                      story={story}
                      variant="home"
                      prefetch={isVisible && index < firstRealIndex + VISIBLE_CARDS}
                      locale={locale}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {canBrowse && (
            <button
              className="editor-picks-arrow editor-picks-arrow--next"
              type="button"
              aria-label={tr("home.nextPicksAria")}
              onClick={() => move(1)}
              disabled={isTransitioning || slideStep === 0}
            >
              <span aria-hidden="true"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
            </button>
          )}
        </div>

        <div className="editor-picks-mobile-viewport" aria-label={tr("home.editorPicks")}>
          <div className="editor-picks-mobile-track">
            {stories.map((story, index) => (
              <div className="editor-picks-card" key={story.id}>
                <StoryCardComponent
                  story={story}
                  variant="home"
                  prefetch={index < VISIBLE_CARDS}
                  locale={locale}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
