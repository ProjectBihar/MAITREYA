import type { ReactNode } from "react";

export default function TrustPage({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <main id="main-content">
      <article className="publication-width pj-static-page">
        <p className="kicker">{kicker}</p>
        <h1>{title}</h1>
        <div className="pj-static-body">{children}</div>
      </article>
    </main>
  );
}
