import type { Metadata } from "next";
import Link from "next/link";
import TrustPage from "../../../components/TrustPage";

export const metadata: Metadata = {
  title: "Ethics & corrections — MAITREYA",
  description:
    "Editorial standards, corrections policy, and how MAITREYA handles errors.",
};

export default function EthicsPage() {
  return (
    <TrustPage kicker="MAITREYA" title="Ethics & corrections">
      <p>
        MAITREYA aims for accuracy, clarity, and fairness. When we err, we
        correct promptly and transparently.
      </p>

      <h2>Standards</h2>
      <ul>
        <li>We distinguish evidence from argument and label uncertainty.</li>
        <li>We do not fabricate quotes, scenes, or data.</li>
        <li>We name sources when safety allows; we explain when we cannot.</li>
        <li>We do not accept undisclosed payment for coverage.</li>
      </ul>

      <h2>Corrections</h2>
      <p>
        Material errors — wrong facts, misleading framing, broken attribution —
        are corrected on the article itself with a dated note when appropriate.
        Minor typos may be fixed silently.
      </p>
      <p>
        To request a correction, email us via{" "}
        <Link href="/contact">Contact</Link> with the article URL, the
        passage in question, and your source if you have one.
      </p>

      <h2>Updates</h2>
      <p>
        Essays may be updated after publication to add context or fix errors.
        Significant updates are noted on the piece when they change the reader’s
        understanding of the argument.
      </p>

      <p>
        <Link href="/about">About</Link> · <Link href="/privacy">Privacy</Link>
      </p>
    </TrustPage>
  );
}
