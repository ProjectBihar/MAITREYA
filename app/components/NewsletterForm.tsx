"use client";

import { useState, type FormEvent } from "react";

/*
 * Newsletter signup — double opt-in when provider is configured.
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
      <label className="newsletter-label" htmlFor="newsletter-email">
        Email address
      </label>

      <div className="newsletter-fields">
        <input
          id="newsletter-email"
          type="email"
          name="email"
          placeholder="Email address"
          required
          aria-describedby={
            status === "idle" ? undefined : "newsletter-message"
          }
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
      </div>

      {status !== "idle" && (
        <p
          id="newsletter-message"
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
