"use client";

import { useEffect, useState } from "react";

export type ToastKind = "info" | "success" | "error";

export function toast(
  message: string,
  kind: ToastKind = "info"
): void {
  if (typeof window === "undefined") return;

  window.dispatchEvent(
    new CustomEvent("pj-toast", { detail: { message, kind, id: Date.now() + Math.random() } })
  );
}

type ToastItem = {
  id: number;
  message: string;
  kind: ToastKind;
};

export default function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    function onToast(event: Event) {
      const detail = (event as CustomEvent).detail as Omit<ToastItem, never>;

      setItems((current) => [...current.slice(-4), detail]);

      setTimeout(() => {
        setItems((current) => current.filter((item) => item.id !== detail.id));
      }, 4200);
    }

    window.addEventListener("pj-toast", onToast);

    return () => window.removeEventListener("pj-toast", onToast);
  }, []);

  return (
    <div className="pj-toasts" aria-live="polite">
      {items.map((item) => (
        <div key={item.id} className={`pj-toast ${item.kind}`}>
          {item.message}
        </div>
      ))}
    </div>
  );
}
