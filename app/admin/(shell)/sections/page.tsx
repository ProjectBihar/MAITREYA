import { createClient } from "../../../../lib/supabase/server";
import { isMissingColumn } from "../../../../lib/supabase/missing-column";
import TaxonomyManager, {
  type TaxonomyItem,
} from "../../components/TaxonomyManager";
import { taxonomyUsage } from "../../../../lib/admin-taxonomy-usage";

export const dynamic = "force-dynamic";

export default async function SectionsPage() {
  const supabase = createClient();

  let categories: Array<Record<string, unknown>> | null = null;
  let error: { message: string } | null = null;

  {
    const first = await supabase
      .from("categories")
      .select("id, name, name_mai, name_bho, name_mag, slug")
      .order("name");

    if (isMissingColumn(first.error)) {
      const retry = await supabase
        .from("categories")
        .select("id, name, slug")
        .order("name");
      categories = (retry.data ?? null) as unknown as Array<Record<string, unknown>> | null;
      error = retry.error;
    } else {
      categories = (first.data ?? null) as unknown as Array<Record<string, unknown>> | null;
      error = first.error;
    }
  }

  let usage = new Map<string, number>();
  let usageError: string | null = null;
  try {
    usage = await taxonomyUsage(supabase, "category_id");
  } catch (cause) {
    usageError = cause instanceof Error ? cause.message : "Could not count section articles.";
  }

  const items: TaxonomyItem[] = (categories ?? []).map((c) => ({
    id: c.id as string,
    name: String(c.name),
    name_mai: (c.name_mai as string | null) ?? null,
    name_bho: (c.name_bho as string | null) ?? null,
    name_mag: (c.name_mag as string | null) ?? null,
    slug: (c.slug as string | null) ?? null,
    bio: null,
    usage: usage.get(c.id as string) ?? 0,
  }));

  return (
    <div className="pj-page">
      <header className="pj-page-head">
        <p className="admin-eyebrow">TAXONOMY</p>

        <h1>Sections</h1>

        <p className="pj-page-sub">
          The magazine&apos;s table of contents. Edit section names in English,
          Maithili, Bhojpuri, and Magahi.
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
