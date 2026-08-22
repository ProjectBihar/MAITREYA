"use client";

import { useEffect, useState } from "react";

/**
 * Fixed reading-progress indicator for longform pieces.
 * Respects prefers-reduced-motion by design (no animation, width only).
 */
export default function ReadingProgress() {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    let frame = 0;

    function update() {
      frame = 0;

      const article = document.querySelector<HTMLElement>(
        "article.article-body, .article-body"
      );
      const root = document.documentElement;

      if (!article) {
        setPercent(0);
        return;
      }

      const start = article.getBoundingClientRect().top + window.scrollY;
      const total = article.offsetHeight - window.innerHeight * 0.6;

      if (total <= 0) {
        setPercent(window.scrollY > start ? 100 : 0);
        return;
      }

      const scrolled = window.scrollY - start;
      const next = Math.min(100, Math.max(0, Math.round((scrolled / total) * 100)));

      setPercent(next);
      void root;
    }

    function onScroll() {
      if (!frame) {
        frame = window.requestAnimationFrame(update);
      }
    }

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      className="reading-progress"
      role="progressbar"
      aria-label="Reading progress"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="reading-progress-fill" style={{ width: `${percent}%` }} />
    </div>
  );
}
