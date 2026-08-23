"use client";

import { useEffect } from "react";

/*
 * Fire-and-forget view beacon. Runs once per mount; the sessionStorage
 * guard keeps React StrictMode double-invocation from double-counting.
 */
export default function ViewCounter({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `pj-viewed:${slug}`;

    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* private mode — count anyway */
    }

    void fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
      keepalive: true,
    }).catch(() => undefined);
  }, [slug]);

  return null;
}
