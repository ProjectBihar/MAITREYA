"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "./Toasts";

/** Keeps the cron-free scheduler on one protected, newsletter-aware path. */
export default function PublishDueOnLoad() {
  const router = useRouter();

  useEffect(() => {
    let active = true;

    void fetch("/api/publish-due", {
      method: "POST",
      credentials: "include",
    })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as {
          promoted?: number;
          retried?: number;
          reconciled?: number;
          newsletter?: { failed?: number };
        };
      })
      .then((result) => {
        if (!active || !result) return;

        if (result.promoted) {
          toast(
            `${result.promoted} scheduled article${result.promoted === 1 ? "" : "s"} published.`,
            result.newsletter?.failed ? "error" : "success"
          );
          router.refresh();
        } else if ((result.retried || result.reconciled) && result.newsletter?.failed) {
          toast("A publication email retry still needs attention.", "error");
        }
      })
      .catch(() => {
        // The dashboard remains usable; the next visit retries due work.
      });

    return () => {
      active = false;
    };
  }, [router]);

  return null;
}
