"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <main className="publication-state-page">
      <p className="kicker">MAITREYA</p>

      <h1>
        Something went wrong
      </h1>

      <p className="publication-state-copy">
        An unexpected error occurred. Please try again.
      </p>

      <button
        onClick={() => reset()}
        className="publication-state-action"
      >
        Try again
      </button>
    </main>
  );
}
