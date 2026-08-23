import { createClient } from "../../../../lib/supabase/server";
import TaxonomyManager, {
  type TaxonomyItem,
} from "../../components/TaxonomyManager";

export const dynamic = "force-dynamic";

export default async function SectionsPage() {
  const supabase = createClient();

  const [{ data: categories }, { data: articles }] = await Promise.all([
    supabase.from("categories").select("id, name, slug").order("name"),
    supabase.from("articles").select("category_id"),
  ]);

  const usage = new Map<string, number>();

  for (const row of (articles ?? []) as Array<{ category_id: string | null }>) {
    if (row.category_id) {
      usage.set(row.category_id, (usage.get(row.category_id) ?? 0) + 1);
    }
  }

  const items: TaxonomyItem[] = ((categories ?? []) as Array<Record<string, unknown>>).map(
    (c) => ({
      id: c.id as string,
      name: String(c.name),
      slug: (c.slug as string | null) ?? null,
      bio: null,
      usage: usage.get(c.id as string) ?? 0,
    })
  );

  return (
    <div className="pj-page">
      <header className="pj-page-head">
        <p className="admin-eyebrow">TAXONOMY</p>

        <h1>Sections</h1>

        <p className="pj-page-sub">
          The magazine&apos;s table of contents. Sections drive the menu, section
          pages and related-story matching.
        </p>
      </header>

      <TaxonomyManager kind="categories" items={items} />
    </div>
  );
}
