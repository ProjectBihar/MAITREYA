import Link from "next/link";
import PublicHeader from "../../components/PublicHeader";
import Footer from "../../components/Footer";

export default function NewsletterConfirmedPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  const failed = searchParams.error === "1";

  return (
    <main id="main-content">
      <PublicHeader backHref="/" />

      <section className="publication-width pj-static-page">
        <p className="kicker">NEWSLETTER</p>
        <h1>{failed ? "Link not recognised" : "You’re confirmed"}</h1>
        <div className="pj-static-body">
          {failed ? (
            <p>
              This confirmation link may have expired or already been used. You
              can subscribe again from the homepage.
            </p>
          ) : (
            <p>
              Your subscription is active. New essays will arrive by email when
              we publish.
            </p>
          )}
          <p><Link href="/">Back to MAITREYA</Link></p>
        </div>
      </section>

      <Footer />
    </main>
  );
}
