import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  console.log("MISSING ENV");
  process.exit(1);
}

const supabase = createClient(url, key);

// Exact replica of app/page.tsx main query.
const { data, error } = await supabase
  .from("articles")
  .select(
    `
        id,
        title,
        subtitle,
        slug,
        status,
        published_at,
        author_id,
        category_id,
        cover_image_id,
        featured,
        editorial_order
      `
  )
  .eq("status", "published");

console.log("ERROR:", JSON.stringify(error, null, 2));
console.log("ROWS:", Array.isArray(data) ? data.length : data);

// And the Most Read probe:
const mr = await supabase
  .from("articles")
  .select("id")
  .eq("status", "published")
  .order("view_count", { ascending: false })
  .limit(8);
console.log("MOSTREAD ERROR:", JSON.stringify(mr.error, null, 2));
