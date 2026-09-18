"use client";

import { useEffect, useState } from "react";

export type ToastKind = "info" | "success" | "error";
type ToastOptions = { actionLabel?: string; onAction?: () => void | Promise<void>; duration?: number };
type ToastItem = { id: number; message: string; kind: ToastKind; actionLabel?: string; onAction?: () => void | Promise<void>; duration: number };

export function toast(message: string, kind: ToastKind = "info", options: ToastOptions = {}): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("pj-toast", { detail: { message, kind, id: Date.now() + Math.random(), duration: options.duration ?? 4200, actionLabel: options.actionLabel, onAction: options.onAction } satisfies ToastItem }));
}

export default function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    function onToast(event: Event) {
      const item = (event as CustomEvent<ToastItem>).detail;
      setItems((current) => [...current.slice(-3), item]);
      window.setTimeout(() => setItems((current) => current.filter((candidate) => candidate.id !== item.id)), item.duration);
    }
    window.addEventListener("pj-toast", onToast);
    return () => window.removeEventListener("pj-toast", onToast);
  }, []);

  return <div className="pj-toasts" aria-live="polite">
    {items.map((item) => <div key={item.id} className={`pj-toast ${item.kind}`}>
      <span>{item.message}</span>
      {item.actionLabel && item.onAction && <button type="button" onClick={() => { void item.onAction?.(); setItems((current) => current.filter((candidate) => candidate.id !== item.id)); }}>{item.actionLabel}</button>}
    </div>)}
  </div>;
}
