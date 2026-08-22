import LoginForm from "./LoginForm";

export default function LoginPage() {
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

        <LoginForm />
      </div>
    </main>
  );
}