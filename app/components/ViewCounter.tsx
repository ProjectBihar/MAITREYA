"use client";

import { useEffect } from "react";

/*
 * Fire-and-forget view beacon. Counts only when the essay is visible
 * (skips background prefetch). sessionStorage stops StrictMode and
 * same-tab refreshes from hitting the API twice; the database still
 * dedupes per reader per day (migration 0009).
 */
export default function ViewCounter({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `pj-viewed:${slug}`;

    function alreadyCounted(): boolean {
      try {
        return sessionStorage.getItem(key) === "1";
      } catch {
        return false;
      }
    }

    function markCounted() {
      try {
        sessionStorage.setItem(key, "1");
      } catch {
        /* private mode — server still dedupes */
      }
    }

    function send() {
      if (alreadyCounted()) return;
      markCounted();

      void fetch("/api/views", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
        keepalive: true,
      }).catch(() => undefined);
    }

    if (document.visibilityState === "visible") {
      send();
      return;
    }

    function onVisible() {
      if (document.visibilityState === "visible") {
        document.removeEventListener("visibilitychange", onVisible);
        send();
      }
    }

    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [slug]);

  return null;
}
