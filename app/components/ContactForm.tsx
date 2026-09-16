"use client";

import { useState, type FormEvent } from "react";

export default function ContactForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle"
  );
  const [message, setMessage] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");
    setMessage("Sending…");

    const form = e.currentTarget;
    const name = (form.elements.namedItem("name") as HTMLInputElement).value.trim();
    const email = (form.elements.namedItem("email") as HTMLInputElement).value.trim();
    const body = (form.elements.namedItem("message") as HTMLTextAreaElement).value.trim();
    const website = (form.elements.namedItem("website") as HTMLInputElement).value;

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message: body, website }),
      });

      const data = await res.json();

      if (res.ok) {
        setStatus("success");
        setMessage(data.message ?? "Thank you. We have the note.");
        form.reset();
      } else {
        setStatus("error");
        setMessage(data.error ?? "Something went wrong.");
      }
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <label htmlFor="contact-name">Name</label>
      <input
        id="contact-name"
        name="name"
        type="text"
        autoComplete="name"
        required
        maxLength={120}
        disabled={status === "loading"}
      />

      <label htmlFor="contact-email">Email</label>
      <input
        id="contact-email"
        name="email"
        type="email"
        autoComplete="email"
        required
        disabled={status === "loading"}
      />

      <div className="contact-honeypot" aria-hidden="true">
        <input
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          hidden
        />
      </div>

      <label htmlFor="contact-message">Message</label>
      <textarea
        id="contact-message"
        name="message"
        required
        rows={8}
        maxLength={4000}
        disabled={status === "loading"}
      />

      <button type="submit" disabled={status === "loading"}>
        {status === "loading" ? "Sending…" : "Send"}
      </button>

      {status !== "idle" && (
        <p
          className={`contact-form-status form-status form-status--${status === "success" ? "success" : status === "error" ? "error" : "pending"}`}
          role="status"
        >
          {message}
        </p>
      )}
    </form>
  );
}
