import { createClient } from "../../../../lib/supabase/server";
import MediaLibrary, {
  type MediaItem,
} from "../../components/MediaLibrary";

export const dynamic = "force-dynamic";

export default async function MediaPage() {
  const supabase = createClient();

  const { data } = await supabase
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
      `
    )
    .order("created_at", { ascending: false })
    .limit(200);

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

  return (
    <div className="pj-page pj-page-wide">
      <header className="pj-page-head">
        <p className="admin-eyebrow">LIBRARY</p>

        <h1>Media</h1>

        <p className="pj-page-sub">
          Photographs and cover art, with credits that travel with the image.
        </p>
      </header>

      <MediaLibrary items={items} />
    </div>
  );
}
