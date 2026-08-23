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
    <main
      style={{
        padding: "120px 24px",
        textAlign: "center",
        maxWidth: "600px",
        margin: "0 auto",
      }}
    >
      <p className="kicker">PROJECT BIHAR JOURNAL</p>

      <h1 style={{ fontSize: "36px", margin: "16px 0" }}>
        Something went wrong
      </h1>

      <p
        style={{
          fontSize: "18px",
          color: "var(--muted)",
          marginBottom: "32px",
        }}
      >
        An unexpected error occurred. Please try again.
      </p>

      <button
        onClick={() => reset()}
        style={{
          padding: "12px 24px",
          border: "1px solid var(--ink)",
          borderRadius: "2px",
          fontSize: "14px",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          cursor: "pointer",
          background: "var(--paper)",
          color: "var(--ink)",
        }}
      >
        Try again
      </button>
    </main>
  );
}
