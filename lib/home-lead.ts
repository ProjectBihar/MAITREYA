import { createPublicClient } from "./supabase/public";
import { authorPublicSlug } from "./author-url";
import { makePublicUrl } from "./storage-url";
import type { ArticleWithData, Author, Category, Media } from "./types";

const LEAD_SELECT = `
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
`;

type LeadRow = ArticleWithData;

export async function fetchLeadArticleRow(): Promise<LeadRow | null> {
  const supabase = createPublicClient();

  const { data: leadRow, error } = await supabase
    .from("articles")
    .select(LEAD_SELECT)
    .eq("status", "published")
    .order("featured", { ascending: false })
    .order("editorial_order", { ascending: true })
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Failed to load lead article:", error);
    return null;
  }

  return (leadRow as LeadRow | null) ?? null;
}

export async function hydrateLeadArticle(
  leadRow: LeadRow
): Promise<ArticleWithData> {
  const supabase = createPublicClient();
  const authorId = leadRow.author_id as string | null;
  const categoryId = leadRow.category_id as string | null;
  const coverImageId = leadRow.cover_image_id as string | null;

  const [{ data: author }, { data: category }, { data: coverImage }] =
    await Promise.all([
      authorId
        ? supabase
            .from("authors")
            .select("id, name, slug")
            .eq("id", authorId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      categoryId
        ? supabase
            .from("categories")
            .select("id, name")
            .eq("id", categoryId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      coverImageId
        ? supabase
            .from("media")
            .select("id, filename, storage_path, alt_text, caption, credit")
            .eq("id", coverImageId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  const typedAuthor = author as Author | null;
  const typedCategory = category as Category | null;
  const typedCover = coverImage as Media | null;

  return {
    ...leadRow,
    authorName: typedAuthor?.name ?? "MAITREYA",
    authorSlug: typedAuthor
      ? authorPublicSlug({ slug: typedAuthor.slug, name: typedAuthor.name })
      : "maitreya",
    categoryName: typedCategory?.name ?? "Bihar’s Future",
    coverImageUrl: makePublicUrl(supabase, typedCover?.storage_path ?? null),
    coverImageAlt: typedCover?.alt_text ?? leadRow.title,
  };
}

export async function fetchLeadArticle(): Promise<ArticleWithData | null> {
  const leadRow = await fetchLeadArticleRow();

  if (!leadRow) {
    return null;
  }

  return hydrateLeadArticle(leadRow);
}
