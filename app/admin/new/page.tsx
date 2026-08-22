import Link from "next/link";
import { createClient } from "../../../lib/supabase/server";
import NewArticleForm from "./NewArticleForm";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Author = {
  id: string;
  name: string;
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

export default async function NewArticlePage() {
  const supabase = createClient();

  const [{ data: authors }, { data: categories }] =
    await Promise.all([
      supabase
        .from("authors")
        .select("id, name")
        .order("name", { ascending: true }),

      supabase
        .from("categories")
        .select("id, name, slug")
        .order("name", { ascending: true }),
    ]);

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div>
          <Link
            href="/admin"
            className="admin-text-link"
          >
            ← Back to articles
          </Link>

          <p className="admin-eyebrow">
            PROJECT BIHAR JOURNAL
          </p>

          <h1>New article</h1>

          <p className="admin-description">
            Write and prepare a new article for publication.
          </p>
        </div>
      </header>

      <section className="admin-content">
        <NewArticleForm
          authors={(authors ?? []) as Author[]}
          categories={(categories ?? []) as Category[]}
        />
      </section>
    </main>
  );
}