import { createClient } from "../../../../lib/supabase/server";
import type { Option } from "../../../../lib/types";
import ArticleForm from "../../components/ArticleForm";

export const dynamic = "force-dynamic";

export default async function NewArticlePage() {
  const supabase = createClient();

  const [{ data: authors }, { data: categories }] = await Promise.all([
    supabase.from("authors").select("id, name").order("name"),
    supabase.from("categories").select("id, name, slug").order("name"),
  ]);

  return (
    <div className="pj-page pj-page-wide pj-editor-page">
      <header className="pj-page-head">
        <p className="admin-eyebrow">NEW ARTICLE</p>
        <h1>New article</h1>
        <p className="pj-page-sub">
          Autosave begins once the article exists as a draft. Press{" "}
          <kbd>⌘S</kbd> to save, <kbd>⌘↵</kbd> to publish.
        </p>
      </header>

      <ArticleForm
        mode="new"
        authors={(authors ?? []) as Option[]}
        categories={(categories ?? []) as Option[]}
      />
    </div>
  );
}
