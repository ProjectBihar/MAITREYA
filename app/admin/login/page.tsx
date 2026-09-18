import LoginForm from "./LoginForm";

type LoginPageProps = {
  searchParams: { denied?: string; next?: string; error?: string };
};

export default function LoginPage({
  searchParams,
}: LoginPageProps) {
  return (
    <main className="admin-login-page">
      <div className="admin-login-identity" aria-hidden="true">
        <span>MAITREYA</span>
        <div><i />Editorial workspace</div>
      </div>
      <div className="admin-login-card">
        <p className="admin-eyebrow">
          MAITREYA
        </p>

        <h1>Editor</h1>

        <p className="admin-login-description">
          Sign in to manage the journal.
        </p>

        {searchParams.denied === "1" && (
          <p role="alert" className="admin-login-error">
            This account is signed in but does not have MAITREYA admin access.
            The account needs the <code>maitreya_admin</code> claim in Supabase.
          </p>
        )}

        {searchParams.error === "auth_callback_failed" && (
          <p role="alert" className="admin-login-error">
            The sign-in or recovery link could not be completed. It may have
            expired. Request a new link and try again.
          </p>
        )}

        <LoginForm nextPath={searchParams.next} />
      </div>
    </main>
  );
}
