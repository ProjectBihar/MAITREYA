import Link from "next/link";
import PublicHeader from "../../components/PublicHeader";
import Footer from "../../components/Footer";

export default function NewsletterUnsubscribedPage({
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
        <h1>{failed ? "Link not recognised" : "Unsubscribed"}</h1>
        <div className="pj-static-body">
          {failed ? (
            <p>This unsubscribe link is invalid or has already been used.</p>
          ) : (
            <p>You will no longer receive email from MAITREYA.</p>
          )}
          <p><Link href="/">Back to MAITREYA</Link></p>
        </div>
      </section>

      <Footer />
    </main>
  );
}
