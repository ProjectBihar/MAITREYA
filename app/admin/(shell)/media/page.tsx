import Link from "next/link";
import { createClient } from "../../../../lib/supabase/server";
import MediaLibrary, {
  type MediaItem,
} from "../../components/MediaLibrary";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 48;

export default async function MediaPage({
  searchParams,
}: {
  searchParams?: { page?: string };
}) {
  const supabase = createClient();
  const requested = Number(searchParams?.page ?? 1);
  const page = Number.isSafeInteger(requested) && requested > 0 ? requested : 1;

  const { data, count, error } = await supabase
    .from("media")
    .select(
      `
        id,
        filename,
        storage_path,
        alt_text,
        caption,
        credit,
        created_at
      `,
      { count: "exact" }
    )
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const items: MediaItem[] = ((data ?? []) as Array<Record<string, unknown>>).map(
    (row) => ({
      id: row.id as string,
      filename: row.filename as string,
      storage_path: row.storage_path as string,
      alt_text: (row.alt_text as string | null) ?? null,
      caption: (row.caption as string | null) ?? null,
      credit: (row.credit as string | null) ?? null,
      createdAt: (row.created_at as string | null) ?? null,
      publicUrl: supabase.storage
        .from("article-images")
        .getPublicUrl(row.storage_path as string).data.publicUrl,
    })
  );

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="pj-page pj-page-wide">
      <header className="pj-page-head">
        <p className="admin-eyebrow">LIBRARY</p>

        <h1>Media</h1>

        <p className="pj-page-sub">
          Photographs and cover art, with credits that travel with the image.
        </p>
      </header>

      {error ? (
        <p className="admin-message" role="alert">Could not load media: {error.message}</p>
      ) : (
        <>
          <MediaLibrary items={items} total={count ?? items.length} />
          {totalPages > 1 && (
            <nav className="pj-media-pages" aria-label="Media library pages">
              {page > 1 && <Link href={`/admin/media?page=${page - 1}`}>← Newer images</Link>}
              <span>Page {page} of {totalPages}</span>
              {page < totalPages && (
                <Link href={`/admin/media?page=${page + 1}`}>Older images {"\u2192"}</Link>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
