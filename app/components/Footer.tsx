import Link from "next/link";
import { createPublicClient } from "../../lib/supabase/public";
import { BASE_URL } from "../../lib/site";

type Section = { name: string; slug: string };

export default async function Footer() {
  const supabase = createPublicClient();

  const { data: categories } = await supabase
    .from("categories")
    .select("name, slug")
    .order("name");

  const sections = ((categories ?? []) as Section[]).filter((s) => s.slug);

  return (
    <footer className="publication-footer publication-width">
      <div className="publication-logo">MAITREYA</div>

      <div>
        <p>Ideas, evidence, and stories for Bihar’s next chapter.</p>

        <small>© 2026 MAITREYA · <Link href="/privacy">Privacy</Link> · <Link href="/ethics">Ethics</Link></small>
      </div>

      <div>
        <p>Explore</p>

        <Link href="/">Home</Link>
        <Link href="/journal">Archive</Link>
        <Link href="/search">Search</Link>
        <Link href="/about">About</Link>
        <Link href="/masthead">Masthead</Link>
        <Link href="/contact">Contact</Link>
        <a href={`${BASE_URL}/rss.xml`}>RSS</a>
      </div>

      {sections.length > 0 && (
        <div>
          <p>Sections</p>

          {sections.map((section) => (
            <Link
              key={section.slug}
              href={`/journal/category/${section.slug}`}
            >
              {section.name}
            </Link>
          ))}
        </div>
      )}

      <div>
        <p>Follow</p>

        <a
          href="https://x.com/ProjectBihar"
          target="_blank"
          rel="noopener noreferrer"
        >
          X / Twitter
        </a>
      </div>
    </footer>
  );
}
