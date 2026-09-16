import type { Metadata } from "next";
import Link from "next/link";
import TrustPage from "../../../components/TrustPage";

export const metadata: Metadata = {
  title: "Privacy — MAITREYA",
  description: "How MAITREYA handles reader data and privacy.",
};

export default function PrivacyPage() {
  return (
    <TrustPage kicker="MAITREYA" title="Privacy">
      <p>
        MAITREYA collects only what we need to publish and to run this site.
        We do not sell subscriber lists or reader data.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Newsletter:</strong> email address, subscription status, and
          timestamps when you subscribe, confirm, or unsubscribe.
        </li>
        <li>
          <strong>Analytics:</strong> coarse article view counts (no named
          reader profiles). Raw IP addresses are not stored; a secret-keyed,
          article-specific token expires from counting purposes each UTC day
          and is used only to prevent duplicate refresh counts.
        </li>
        <li>
          <strong>Admin accounts:</strong> email and authentication data
          managed by our auth provider (Supabase).
        </li>
      </ul>

      <h2>How we use it</h2>
      <p>
        Email addresses are used to send the newsletter you requested. View
        counts help us understand readership at an aggregate level. We do not
        use third-party ad trackers on article pages.
      </p>

      <h2>Hosting</h2>
      <p>
        The site is hosted on Vercel; editorial data is stored in Supabase.
        Both process data as infrastructure providers under their respective
        terms.
      </p>

      <h2>Your choices</h2>
      <p>
        Every newsletter includes an unsubscribe link. To remove your address
        entirely, use that link or write to us via{" "}
        <Link href="/contact">Contact</Link>.
      </p>

      <p>
        <Link href="/ethics">Ethics & corrections</Link> ·{" "}
        <Link href="/about">About</Link>
      </p>
    </TrustPage>
  );
}
