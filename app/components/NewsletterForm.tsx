"use client";

import { useState, type FormEvent } from "react";
import { useLocale } from "./LocaleProvider";

export default function NewsletterForm() {
  const { tr } = useLocale();
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");
    setMessage(tr("newsletter.subscribing"));

    const form = e.currentTarget;
    const email =
      (form.elements.namedItem("email") as HTMLInputElement).value.trim();

    if (!email) {
      setStatus("error");
      setMessage(tr("newsletter.emptyEmail"));
      return;
    }

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (res.ok) {
        setStatus("success");
        setMessage(data.message ?? tr("newsletter.successFallback"));
      } else {
        setStatus("error");
        setMessage(data.error ?? tr("newsletter.errorFallback"));
      }
    } catch {
      setStatus("error");
      setMessage(tr("newsletter.networkError"));
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label className="newsletter-label" htmlFor="newsletter-email">
        {tr("newsletter.emailLabel")}
      </label>

      <div className="newsletter-fields">
        <input
          id="newsletter-email"
          type="email"
          name="email"
          placeholder={tr("newsletter.emailPlaceholder")}
          required
          aria-describedby={
            status === "idle" ? undefined : "newsletter-message"
          }
          aria-invalid={status === "error"}
          disabled={status === "loading"}
        />

        <button
          type="submit"
          disabled={status === "loading"}
        >
          {status === "loading"
            ? tr("newsletter.subscribing")
            : tr("newsletter.subscribe")}
        </button>
      </div>

      {status !== "idle" && (
        <p
          id="newsletter-message"
          className={`newsletter-status form-status form-status--${status === "success" ? "success" : status === "error" ? "error" : "pending"}`}
          role="status"
        >
          {message}
        </p>
      )}
    </form>
  );
}
