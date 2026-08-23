import { createClient } from "../../../../lib/supabase/server";
import TaxonomyManager, {
  type TaxonomyItem,
} from "../../components/TaxonomyManager";

export const dynamic = "force-dynamic";

export default async function AuthorsPage() {
  const supabase = createClient();

  const [{ data: authors }, { data: articles }] = await Promise.all([
    supabase.from("authors").select("id, name, bio, slug").order("name"),
    supabase.from("articles").select("author_id"),
  ]);

  const usage = new Map<string, number>();

  for (const row of (articles ?? []) as Array<{ author_id: string | null }>) {
    if (row.author_id) {
      usage.set(row.author_id, (usage.get(row.author_id) ?? 0) + 1);
    }
  }

  const items: TaxonomyItem[] = ((authors ?? []) as Array<Record<string, unknown>>).map(
    (a) => ({
      id: a.id as string,
      name: String(a.name),
      slug: (a.slug as string | null) ?? null,
      bio: (a.bio as string | null) ?? null,
      usage: usage.get(a.id as string) ?? 0,
    })
  );

  return (
    <div className="pj-page">
      <header className="pj-page-head">
        <p className="admin-eyebrow">MASTHEAD</p>

        <h1>Authors</h1>

        <p className="pj-page-sub">
          Bylines and bios. An author page appears automatically at
          /authors/&lt;name&gt; once they have published work.
        </p>
      </header>

      <TaxonomyManager kind="authors" items={items} />
    </div>
  );
}
