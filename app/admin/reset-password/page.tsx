"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });

    setLoading(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setDone(true);
  }

  if (done) {
    return (
      <main className="admin-login-page">
        <div className="admin-login-card">
          <p className="admin-eyebrow">PROJECT BIHAR JOURNAL</p>
          <h1>Password updated</h1>
          <p className="admin-login-description">
            You can now sign in with your new password.
          </p>
          <button
            type="button"
            className="admin-login-submit"
            onClick={() => router.push("/admin/login")}
          >
            Go to sign in
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <p className="admin-eyebrow">PROJECT BIHAR JOURNAL</p>
        <h1>Reset password</h1>
        <p className="admin-login-description">
          Choose a new password for your account.
        </p>

        <form onSubmit={handleSubmit} className="admin-login-form">
          <label htmlFor="new-password">New password</label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            required
            autoFocus
          />

          <label htmlFor="confirm-password">Confirm password</label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Re-enter password"
            required
          />

          {error && (
            <p role="alert" className="admin-login-error">
              {error}
            </p>
          )}

          <button type="submit" className="admin-login-submit" disabled={loading}>
            {loading ? "Updating…" : "Update password"}
          </button>
        </form>
      </div>
    </main>
  );
}
