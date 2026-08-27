"use client";

import { useEffect, useRef } from "react";

/**
 * Fixed reading-progress indicator for longform pieces.
 * Width is driven with transform (no React state on scroll).
 */
export default function ReadingProgress() {
  const barRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    const fill = fillRef.current;
    const article = document.querySelector<HTMLElement>(
      "article.article-body, .article-body"
    );

    if (!bar || !fill) return;

    const progressBar = bar;
    const progressFill = fill;
    let frame = 0;

    function update() {
      frame = 0;

      if (!article) {
        progressFill.style.transform = "scaleX(0)";
        progressBar.setAttribute("aria-valuenow", "0");
        return;
      }

      const start = article.getBoundingClientRect().top + window.scrollY;
      const total = article.offsetHeight - window.innerHeight * 0.6;

      let ratio = 0;

      if (total <= 0) {
        ratio = window.scrollY > start ? 1 : 0;
      } else {
        ratio = Math.min(1, Math.max(0, (window.scrollY - start) / total));
      }

      progressFill.style.transform = `scaleX(${ratio})`;
      progressBar.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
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
      ref={barRef}
      className="reading-progress"
      role="progressbar"
      aria-label="Reading progress"
      aria-valuenow={0}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div ref={fillRef} className="reading-progress-fill" />
    </div>
  );
}
