import { createClient } from "@supabase/supabase-js";

// Replicates lib/supabase/public.ts exactly (anon/publishable key).
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const s = createClient(url, key, { auth: { persistSession: false } });

// 1. Can anon read media?
const { data: media, error: mediaErr } = await s
  .from("media")
  .select("id, filename, storage_path")
  .limit(5);
console.log("MEDIA anon read error:", JSON.stringify(mediaErr));
console.log("MEDIA rows visible to anon:", Array.isArray(media) ? media.length : media);

// 2. Do published articles carry cover_image_id?
const { data: arts, error: artErr } = await s
  .from("articles")
  .select("id, slug, title, cover_image_id, featured, editorial_order, view_count")
  .eq("status", "published")
  .limit(20);
console.log("ARTICLES error:", JSON.stringify(artErr));
if (Array.isArray(arts)) {
  const withCover = arts.filter((a) => a.cover_image_id);
  console.log(`published=${arts.length} · withCover=${withCover.length}`);
  for (const a of arts.slice(0, 6)) {
    console.log(" -", a.slug, "| cover:", a.cover_image_id ? a.cover_image_id.slice(0, 8) : "NULL", "| feat:", a.featured, "| ord:", a.editorial_order, "| views:", a.view_count);
  }
  // 3. For those covers, is the storage path resolvable & public URL fetchable?
  if (withCover.length > 0) {
    const ids = withCover.map((a) => a.cover_image_id);
    const { data: m2, error: e2 } = await s.from("media").select("id, storage_path").in("id", ids);
    console.log("COVER media fetch error:", JSON.stringify(e2), "rows:", m2?.length ?? 0);
    if (m2 && m2[0]) {
      const pub = s.storage.from("article-images").getPublicUrl(m2[0].storage_path).data.publicUrl;
      console.log("SAMPLE public URL:", pub);
      try {
        const head = await fetch(pub, { method: "GET" });
        console.log("STORAGE fetch status:", head.status, head.headers.get("content-type"));
      } catch (e) {
        console.log("STORAGE fetch failed:", e.message);
      }
    }
  }
}
