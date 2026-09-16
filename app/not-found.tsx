import Link from "next/link";
import PublicHeader from "./components/PublicHeader";
import Footer from "./components/Footer";

export default function NotFound() {
  return (
    <main id="main-content">
      <PublicHeader />

      <section className="publication-width publication-state-page">
        <p className="kicker">MAITREYA</p>

        <h1>
          404
        </h1>

        <p className="publication-state-copy">
          The page you&apos;re looking for doesn&apos;t exist.
        </p>

        <Link href="/" className="publication-state-action">
          Return to the Journal
        </Link>
      </section>

      <Footer />
    </main>
  );
}
