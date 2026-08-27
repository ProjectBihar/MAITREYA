import type { Metadata } from "next";
import Link from "next/link";
import { createPublicClient } from "../../../../lib/supabase/public";
import { authorPublicPath } from "../../../../lib/author-url";
import TrustPage from "../../../components/TrustPage";

export const metadata: Metadata = {
  title: "Masthead — MAITREYA",
  description: "Editors and contributors behind MAITREYA.",
};

type AuthorRow = {
  name: string;
  bio: string | null;
  slug: string | null;
};

export default async function MastheadPage() {
  const supabase = createPublicClient();

  const { data: authors } = await supabase
    .from("authors")
    .select("name, bio, slug")
    .order("name");

  const rows = ((authors ?? []) as AuthorRow[]).filter((a) => a.name);

  return (
    <TrustPage kicker="MAITREYA" title="Masthead">
      <p>
        MAITREYA is produced by a small editorial team. Names below reflect
        contributors who appear on published work.
      </p>

      {rows.length === 0 ? (
        <p>No contributors listed yet.</p>
      ) : (
        <ul className="pj-masthead-list">
          {rows.map((author) => (
            <li key={author.name}>
              <strong>
                {author.slug ? (
                  <Link href={authorPublicPath(author)}>{author.name}</Link>
                ) : (
                  author.name
                )}
              </strong>
              {author.bio && <p>{author.bio}</p>}
            </li>
          ))}
        </ul>
      )}

      <p>
        <Link href="/about">About</Link> · <Link href="/contact">Contact</Link>
      </p>
    </TrustPage>
  );
}
