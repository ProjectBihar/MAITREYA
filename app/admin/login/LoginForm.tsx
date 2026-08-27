"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";
import { safeAdminNext } from "../../../lib/safe-admin-path";

export default function LoginForm({ nextPath }: { nextPath?: string }) {
  const router = useRouter();
  const redirectTo = safeAdminNext(nextPath);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    router.push(redirectTo);
    router.refresh();
  }

  async function handleResetPassword() {
    if (!email.trim()) {
      setError("Enter your email above, then click Forgot password.");
      return;
    }

    setError("");
    setResetting(true);

    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${window.location.origin}/auth/callback?next=/admin/reset-password`,
      }
    );

    setResetting(false);

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setResetSent(true);
  }

  if (resetSent) {
    return (
      <div className="admin-login-reset-sent">
        <p>
          Check <strong>{email}</strong> for a password-reset link.
        </p>
        <p className="admin-login-hint">
          The link expires in 1 hour. Check spam if you don&apos;t see it.
        </p>
        <button type="button" onClick={() => setResetSent(false)}>
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="admin-login-form">
      <label htmlFor="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Email address"
        required
      />

      <label htmlFor="password">Password</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="Password"
        required
      />

      {error && (
        <p role="alert" className="admin-login-error">
          {error}
        </p>
      )}

      <button type="submit" disabled={loading}>
        {loading ? "Signing in…" : "Sign in"}
      </button>

      <button
        type="button"
        className="admin-login-forgot"
        onClick={handleResetPassword}
        disabled={resetting}
      >
        {resetting ? "Sending…" : "Forgot password?"}
      </button>
    </form>
  );
}