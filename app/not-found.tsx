import Link from "next/link";
import PublicHeader from "./components/PublicHeader";
import Footer from "./components/Footer";

export default function NotFound() {
  return (
    <main id="main-content">
      <PublicHeader />

      <section
        className="publication-width"
        style={{
          padding: "120px 0",
          textAlign: "center",
        }}
      >
        <p className="kicker">PROJECT BIHAR JOURNAL</p>

        <h1 style={{ fontSize: "48px", margin: "16px 0" }}>
          404
        </h1>

        <p
          style={{
            fontSize: "18px",
            color: "var(--muted)",
            marginBottom: "32px",
          }}
        >
          The page you&apos;re looking for doesn&apos;t exist.
        </p>

        <Link
          href="/"
          style={{
            display: "inline-block",
            padding: "12px 24px",
            border: "1px solid var(--ink)",
            borderRadius: "2px",
            fontSize: "14px",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          Return to the Journal
        </Link>
      </section>

      <Footer />
    </main>
  );
}
