"use client";

import { useEffect, useState } from "react";

/**
 * Skip link — on article pages targets the essay body; elsewhere targets main.
 */
export default function SkipLink() {
  const [target, setTarget] = useState("#main-content");

  useEffect(() => {
    setTarget(
      document.getElementById("article-content")
        ? "#article-content"
        : "#main-content"
    );
  }, []);

  return (
    <a href={target} className="skip-link">
      Skip to content
    </a>
  );
}
