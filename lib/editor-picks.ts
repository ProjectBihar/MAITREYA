import { unstable_cache } from "next/cache";
import { authorPublicSlug } from "./author-url";
import { createPublicClient } from "./supabase/public";
import type { Article, StoryCard } from "./types";

const ARTICLE_SELECT = `
  id, title, subtitle, slug, published_at, author_id, category_id,
  cover_image_id, featured, editorial_order
`;

/** Ordered, human-curated collection for the homepage after the opening grid. */
async function fetchEditorPicksUncached(): Promise<StoryCard[]> {
  const supabase = createPublicClient();
  const { data: pickRows, error: picksError } = await supabase
    .from("home_editor_picks")
    .select("position, article_id")
    .order("position", { ascending: true });

  // Local previews made before the migration is applied retain the ordinary
  // homepage instead of failing the whole route.
  if (picksError) {
    if (picksError.code === "42P01" || picksError.code === "PGRST205") {
      return [];
    }
    throw picksError;
  }

  const orderedIds = (pickRows ?? []).map((row) => row.article_id as string);
  if (orderedIds.length < 3) return [];

  const { data: articleRows, error: articlesError } = await supabase
    .from("articles")
    .select(ARTICLE_SELECT)
    .eq("status", "published")
    .in("id", orderedIds);

  if (articlesError) throw articlesError;

  const rows = ((articleRows ?? []) as unknown as Article[]).filter(
    (article) => !(article.featured && article.editorial_order === 1)
  );
  const authorIds = Array.from(
    new Set(rows.map((row) => row.author_id).filter((id): id is string => Boolean(id)))
  );
  const categoryIds = Array.from(
    new Set(rows.map((row) => row.category_id).filter((id): id is string => Boolean(id)))
  );
  const coverIds = Array.from(
    new Set(rows.map((row) => row.cover_image_id).filter((id): id is string => Boolean(id)))
  );

  const [authorsRes, categoriesRes, coversRes] = await Promise.all([
    authorIds.length
      ? supabase.from("authors").select("id, name, slug").in("id", authorIds)
      : Promise.resolve({ data: [] as unknown }),
    categoryIds.length
      ? supabase.from("categories").select("id, name").in("id", categoryIds)
      : Promise.resolve({ data: [] as unknown }),
    coverIds.length
      ? supabase.from("media").select("id, storage_path").in("id", coverIds)
      : Promise.resolve({ data: [] as unknown }),
  ]);

  const authors = new Map(
    ((authorsRes.data ?? []) as Array<{ id: string; name: string; slug?: string | null }>).map(
      (author) => [author.id, author]
    )
  );
  const categories = new Map(
    ((categoriesRes.data ?? []) as Array<{ id: string; name: string }>).map((category) => [
      category.id,
      category.name,
    ])
  );
  const covers = new Map(
    ((coversRes.data ?? []) as Array<{ id: string; storage_path: string }>).map((media) => [
      media.id,
      supabase.storage.from("article-images").getPublicUrl(media.storage_path).data.publicUrl,
    ])
  );

  const byId = new Map<string, StoryCard>(
    rows.map((row) => {
      const author = row.author_id ? authors.get(row.author_id) : undefined;
      return [
        row.id,
        {
          id: row.id,
          title: row.title,
          subtitle: row.subtitle,
          slug: row.slug,
          published_at: row.published_at,
          coverImageUrl: row.cover_image_id ? (covers.get(row.cover_image_id) ?? null) : null,
          authorName: author?.name ?? "MAITREYA",
          authorSlug: author
            ? authorPublicSlug({ slug: author.slug, name: author.name })
            : undefined,
          categoryName: row.category_id ? (categories.get(row.category_id) ?? null) : null,
          featured: row.featured,
          editorialOrder: row.editorial_order,
        },
      ];
    })
  );

  // A pick that ceased to be public is omitted without disturbing the rest.
  return orderedIds
    .map((id) => byId.get(id))
    .filter((story): story is StoryCard => Boolean(story));
}

export function fetchEditorPicks(): Promise<StoryCard[]> {
  return unstable_cache(fetchEditorPicksUncached, ["editor-picks"], {
    tags: ["editor-picks"],
    revalidate: 60,
  })();
}
