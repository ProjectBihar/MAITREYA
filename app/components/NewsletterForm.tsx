"use client";

import { useState, type FormEvent } from "react";

/*
 * Newsletter signup form.
 * Posts to /api/newsletter — stores to DB, returns feedback.
 * No email provider is active yet (dormant mode).
 */

export default function NewsletterForm() {
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");

    const form = e.currentTarget;
    const email =
      (
        form.elements.namedItem("email") as HTMLInputElement
      ).value.trim();

    if (!email) {
      setStatus("error");
      setMessage("Please enter your email.");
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
        setMessage(
          data.message ?? "You're on the list."
        );
        form.reset();
      } else {
        setStatus("error");
        setMessage(
          data.error ?? "Something went wrong."
        );
      }
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        name="email"
        aria-label="Email address"
        placeholder="Email address"
        required
        disabled={status === "loading"}
      />

      <button
        type="submit"
        disabled={status === "loading"}
      >
        {status === "loading"
          ? "Subscribing..."
          : "Subscribe"}
      </button>

      {status !== "idle" && (
        <p
          className="newsletter-status"
          role="status"
          style={{
            marginTop: "12px",
            fontSize: "14px",
            color:
              status === "success"
                ? "#2d6a4f"
                : "#c1121f",
          }}
        >
          {message}
        </p>
      )}
    </form>
  );
}
