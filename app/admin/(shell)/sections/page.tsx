import { createClient } from "../../../../lib/supabase/server";
import TaxonomyManager, {
  type TaxonomyItem,
} from "../../components/TaxonomyManager";
import { taxonomyUsage } from "../../../../lib/admin-taxonomy-usage";

export const dynamic = "force-dynamic";

export default async function SectionsPage() {
  const supabase = createClient();

  const { data: categories, error } = await supabase
    .from("categories").select("id, name, slug").order("name");
  let usage = new Map<string, number>();
  let usageError: string | null = null;
  try {
    usage = await taxonomyUsage(supabase, "category_id");
  } catch (cause) {
    usageError = cause instanceof Error ? cause.message : "Could not count section articles.";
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

      {error || usageError ? (
        <p className="admin-message" role="alert">{error?.message ?? usageError}</p>
      ) : (
        <TaxonomyManager kind="categories" items={items} />
      )}
    </div>
  );
}
