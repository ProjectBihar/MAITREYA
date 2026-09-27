"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";
import { safeAdminNext } from "../../../lib/safe-admin-path";
import { isMaitreyaAdmin } from "../../../lib/admin-auth";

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

    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      if (!isMaitreyaAdmin(data.user)) {
        await supabase.auth.signOut();
        setError(
          "This account has no MAITREYA admin claim. Ask the owner to grant it in Supabase, then sign in again."
        );
        return;
      }

      router.replace(redirectTo);
      router.refresh();
    } catch {
      setError("Could not sign in. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword() {
    if (!email.trim()) {
      setError("Enter your email above, then click Forgot password.");
      return;
    }

    setError("");
    setResetting(true);

    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/admin/reset-password`,
        }
      );

      if (resetError) {
        setError(resetError.message);
        return;
      }

      setResetSent(true);
    } catch {
      setError("Could not request a reset link. Check your connection and try again.");
    } finally {
      setResetting(false);
    }
  }

  if (resetSent) {
    return (
      <div className="admin-login-reset-sent">
        <p>
          If this account exists, a password-reset link was sent to <strong>{email}</strong>.
        </p>
        <p className="admin-login-hint">
          Check spam if you don&apos;t see it. The link opens this site to finish the reset.
        </p>
        <button type="button" className="btn-secondary" onClick={() => setResetSent(false)}>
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

      <button type="submit" className="admin-login-submit" disabled={loading}>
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
