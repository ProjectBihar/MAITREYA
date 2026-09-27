"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";

export default function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setError("");
    if (password.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      await supabase.auth.signOut();
      setDone(true);
      setPassword("");
      setConfirm("");
    } catch {
      setError("The password could not be updated. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="admin-login-reset-sent">
        <p className="admin-login-description">
          Password updated. Sign in with your new password.
        </p>
        <Link className="admin-login-submit admin-login-link" href="/admin/login">
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="admin-login-description">Choose a new password for your account.</p>
      <form onSubmit={handleSubmit} className="admin-login-form">
        <label htmlFor="new-password">New password</label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <label htmlFor="confirm-password">Confirm password</label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          required
        />
        {error && <p role="alert" className="admin-login-error">{error}</p>}
        <button type="submit" className="admin-login-submit" disabled={loading}>
          {loading ? "Updating…" : "Update password"}
        </button>
      </form>
    </>
  );
}
