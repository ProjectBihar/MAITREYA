import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "../../../components/ContactForm";
import TrustPage from "../../../components/TrustPage";

export const metadata: Metadata = {
  title: "Contact — MAITREYA",
  description: "Reach the MAITREYA editorial team.",
};

export default function ContactPage() {
  return (
    <TrustPage kicker="MAITREYA" title="Contact">
      <p>
        For editorial pitches, corrections, and general correspondence, write
        here. There is no public mailbox on this site.
      </p>
      <ContactForm />
      <p>
        We read every message. Response times vary; we prioritise factual
        corrections and substantive pitches over promotional mail.
      </p>
      <p>
        For press or partnership enquiries, include context, deadline, and the
        piece or project you are asking about.
      </p>
      <p>
        <Link href="/ethics">Ethics & corrections</Link> ·{" "}
        <Link href="/privacy">Privacy</Link>
      </p>
    </TrustPage>
  );
}
