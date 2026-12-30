import { createClient } from "../../../../lib/supabase/server";
import { isMissingColumn } from "../../../../lib/supabase/missing-column";
import TaxonomyManager, {
  type TaxonomyItem,
} from "../../components/TaxonomyManager";
import { taxonomyUsage } from "../../../../lib/admin-taxonomy-usage";

export const dynamic = "force-dynamic";

export default async function AuthorsPage() {
  const supabase = createClient();

  let authors: Array<Record<string, unknown>> | null = null;
  let error: { message: string } | null = null;

  {
    const first = await supabase
      .from("authors")
      .select(
        "id, name, bio, short_bio, bio_mai, bio_bho, bio_mag, short_bio_mai, short_bio_bho, short_bio_mag, avatar_url, slug"
      )
      .order("name");

    if (isMissingColumn(first.error)) {
      const retry = await supabase
        .from("authors")
        .select("id, name, bio, short_bio, avatar_url, slug")
        .order("name");
      authors = (retry.data ?? null) as unknown as Array<Record<string, unknown>> | null;
      error = retry.error;
    } else {
      authors = (first.data ?? null) as unknown as Array<Record<string, unknown>> | null;
      error = first.error;
    }
  }

  let usage = new Map<string, number>();
  let usageError: string | null = null;
  try {
    usage = await taxonomyUsage(supabase, "author_id");
  } catch (cause) {
    usageError = cause instanceof Error ? cause.message : "Could not count article bylines.";
  }

  const items: TaxonomyItem[] = (authors ?? []).map((a) => ({
    id: a.id as string,
    name: String(a.name),
    slug: (a.slug as string | null) ?? null,
    bio: (a.bio as string | null) ?? null,
    short_bio: (a.short_bio as string | null) ?? null,
    bio_mai: (a.bio_mai as string | null) ?? null,
    bio_bho: (a.bio_bho as string | null) ?? null,
    bio_mag: (a.bio_mag as string | null) ?? null,
    short_bio_mai: (a.short_bio_mai as string | null) ?? null,
    short_bio_bho: (a.short_bio_bho as string | null) ?? null,
    short_bio_mag: (a.short_bio_mag as string | null) ?? null,
    avatar_url: (a.avatar_url as string | null) ?? null,
    usage: usage.get(a.id as string) ?? 0,
  }));

  return (
    <div className="pj-page">
      <header className="pj-page-head">
        <p className="admin-eyebrow">MASTHEAD</p>

        <h1>Authors</h1>

        <p className="pj-page-sub">
          Bylines and bios in English, Maithili, Bhojpuri, and Magahi. An author
          page appears at /authors/&lt;name&gt; once they have published work.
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
