import type { SupabaseClient } from "@supabase/supabase-js";

/** Count every article relation, not just the first PostgREST response page. */
export async function taxonomyUsage(
  supabase: SupabaseClient,
  column: "author_id" | "category_id"
): Promise<Map<string, number>> {
  const usage = new Map<string, number>();
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase
      .from("articles")
      .select(column)
      .range(offset, offset + 499);
    if (error) throw error;
    for (const row of (data ?? []) as unknown as Array<Record<string, string | null>>) {
      const id = row[column];
      if (id) usage.set(id, (usage.get(id) ?? 0) + 1);
    }
    if (!data || data.length < 500) break;
  }
  return usage;
}
