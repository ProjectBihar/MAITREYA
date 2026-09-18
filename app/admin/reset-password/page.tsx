import Link from "next/link";
import { cookies } from "next/headers";
import { createClient } from "../../../lib/supabase/server";
import ResetPasswordForm from "./ResetPasswordForm";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  const hasRecoveryLink = cookies().get("maitreya-recovery")?.value === "1";
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <main className="admin-login-page">
      <div className="admin-login-identity" aria-hidden="true">
        <span>MAITREYA</span>
        <div><i />Editorial workspace</div>
      </div>
      <div className="admin-login-card">
        <p className="admin-eyebrow">MAITREYA</p>
        <h1>Reset password</h1>
        {hasRecoveryLink && user ? (
          <ResetPasswordForm />
        ) : (
          <>
            <p className="admin-login-description">
              This recovery link is missing or has expired. Request a new link
              from the sign-in page.
            </p>
            <Link className="admin-login-submit admin-login-link" href="/admin/login">
              Return to sign in
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
