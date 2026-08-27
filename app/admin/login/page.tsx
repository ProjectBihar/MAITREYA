import LoginForm from "./LoginForm";
import { isAdminEmailConfigured } from "../../../lib/admin-auth";

type LoginPageProps = {
  searchParams: { denied?: string; next?: string };
};

export default function LoginPage({
  searchParams,
}: LoginPageProps) {
  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <p className="admin-eyebrow">
          PROJECT BIHAR JOURNAL
        </p>

        <h1>H-panel</h1>

        <p className="admin-login-description">
          Sign in to manage the journal.
        </p>

        {!isAdminEmailConfigured() && (
          <p
            role="alert"
            style={{
              padding: "10px 12px",
              border: "1px solid #d33",
              background: "#fff5f5",
              color: "#a00",
              fontSize: "14px",
              lineHeight: 1.5,
            }}
          >
            Admin is locked: set <code>ADMIN_EMAILS</code> in your environment
            (comma-separated editor addresses), redeploy, then sign in. Also disable
            public sign-up in Supabase → Authentication.
          </p>
        )}

        {searchParams.denied === "1" && isAdminEmailConfigured() && (
          <p
            role="alert"
            style={{
              padding: "10px 12px",
              border: "1px solid #d33",
              background: "#fff5f5",
              color: "#a00",
              fontSize: "14px",
              lineHeight: 1.5,
            }}
          >
            This account does not have admin access. Ask the editor to add your
            email to <code>ADMIN_EMAILS</code>.
          </p>
        )}

        <LoginForm nextPath={searchParams.next} />
      </div>
    </main>
  );
}
