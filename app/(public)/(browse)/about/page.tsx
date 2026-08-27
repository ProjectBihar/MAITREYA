import type { Metadata } from "next";
import Link from "next/link";
import TrustPage from "../../../components/TrustPage";

export const metadata: Metadata = {
  title: "About — MAITREYA",
  description:
    "MAITREYA is an independent magazine of ideas, evidence, and stories for Bihar’s next chapter.",
};

export default function AboutPage() {
  return (
    <TrustPage kicker="MAITREYA" title="About">
      <p>
        MAITREYA is an independent digital magazine devoted to Bihar — its
        economy, politics, culture, land, and the ideas that shape what comes
        next. We publish long-form essays, reportage, and argument: work that
        is careful, readable, and meant to last.
      </p>
      <p>
        We are not a news wire. We take time with subjects that deserve depth:
        why places change, who benefits, what evidence says, and what ordinary
        people experience. Our name points to a future we are willing to argue
        for — not a party line, but a standard of seriousness.
      </p>
      <p>
        MAITREYA is edited and published by the Project Bihar team. We welcome
        correspondence from readers, writers, and researchers. For editorial
        pitches, use the contact page; we read everything, though we cannot
        reply to every note.
      </p>
      <p>
        <Link href="/masthead">Masthead</Link> ·{" "}
        <Link href="/ethics">Ethics & corrections</Link> ·{" "}
        <Link href="/contact">Contact</Link>
      </p>
    </TrustPage>
  );
}
