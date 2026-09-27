import { createClient } from "../../../../lib/supabase/server";
import TaxonomyManager, {
  type TaxonomyItem,
} from "../../components/TaxonomyManager";
import { taxonomyUsage } from "../../../../lib/admin-taxonomy-usage";

export const dynamic = "force-dynamic";

export default async function AuthorsPage() {
  const supabase = createClient();

  const { data: authors, error } = await supabase
    .from("authors").select("id, name, bio, short_bio, avatar_url, slug").order("name");
  let usage = new Map<string, number>();
  let usageError: string | null = null;
  try {
    usage = await taxonomyUsage(supabase, "author_id");
  } catch (cause) {
    usageError = cause instanceof Error ? cause.message : "Could not count article bylines.";
  }

  const items: TaxonomyItem[] = ((authors ?? []) as Array<Record<string, unknown>>).map(
    (a) => ({
      id: a.id as string,
      name: String(a.name),
      slug: (a.slug as string | null) ?? null,
      bio: (a.bio as string | null) ?? null,
      short_bio: (a.short_bio as string | null) ?? null,
      avatar_url: (a.avatar_url as string | null) ?? null,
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

      {error || usageError ? (
        <p className="admin-message" role="alert">{error?.message ?? usageError}</p>
      ) : (
        <TaxonomyManager kind="authors" items={items} />
      )}
    </div>
  );
}
