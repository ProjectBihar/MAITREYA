import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import EditArticleForm from "./EditArticleForm";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type EditArticlePageProps = {
  params: {
    slug: string;
  };
};

type Author = {
  id: string;
  name: string;
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

type ContentBlock =
  | {
      type: "paragraph" | "heading" | "quote";
      text: string;
    }
  | {
      type: "list";
      style: "unordered" | "ordered";
      items: string[];
    }
  | {
      type: "link";
      text: string;
      url: string;
    }
  | {
      type: "image";
      mediaId: string;
      url?: string;
      alt: string;
      caption: string;
      credit: string;
    };

type Article = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  author_id: string;
  category_id: string;
  cover_image_id: string | null;
  status: string;
  content: unknown;
  published_at: string | null;
  featured: boolean;
  editorial_order: number;
};

type CoverImage = {
  id: string;
  filename: string;
  storage_path: string;
  alt_text: string | null;
  caption: string | null;
  credit: string | null;
  public_url: string;
};

function isContentBlock(value: unknown): value is ContentBlock {
  if (!value || typeof value !== "object") {
    return false;
  }

  const block = value as Record<string, unknown>;

  if (block.type === "paragraph" || block.type === "heading" || block.type === "quote") {
    return typeof block.text === "string";
  }

  if (block.type === "list") {
    return (
      (block.style === "unordered" || block.style === "ordered") &&
      Array.isArray(block.items) &&
      block.items.every((item) => typeof item === "string")
    );
  }

  if (block.type === "link") {
    return typeof block.text === "string" && typeof block.url === "string";
  }

  if (block.type === "image") {
    return (
      typeof block.mediaId === "string" &&
      typeof block.alt === "string" &&
      typeof block.caption === "string" &&
      typeof block.credit === "string"
    );
  }

  return false;
}

export default async function EditArticlePage({
  params,
}: EditArticlePageProps) {
  const supabase = createClient();

  const [
    { data: article, error: articleError },
    { data: authors },
    { data: categories },
  ] = await Promise.all([
    supabase
      .from("articles")
      .select(
        `
          id,
          title,
          subtitle,
          slug,
          author_id,
          category_id,
          cover_image_id,
          status,
          content,
          published_at,
          featured,
          editorial_order
        `
      )
      .eq("slug", params.slug)
      .single(),

    supabase
      .from("authors")
      .select("id, name")
      .order("name", { ascending: true }),

    supabase
      .from("categories")
      .select("id, name, slug")
      .order("name", { ascending: true }),
  ]);

  if (articleError || !article) {
    notFound();
  }

  const typedArticle = article as Article;

  const rawContent = Array.isArray(typedArticle.content)
    ? typedArticle.content.filter(isContentBlock)
    : [];

  const inlineMediaIds = rawContent
    .filter((block) => block.type === "image")
    .map((block) => block.mediaId)
    .filter(Boolean);

  const uniqueInlineMediaIds = Array.from(new Set(inlineMediaIds));

  let inlineMediaMap = new Map<string, { storage_path: string }>();

  if (uniqueInlineMediaIds.length > 0) {
    const { data: inlineMedia } = await supabase
      .from("media")
      .select("id, storage_path")
      .in("id", uniqueInlineMediaIds);

    inlineMediaMap = new Map(
      (inlineMedia ?? []).map((media) => [
        media.id as string,
        { storage_path: media.storage_path as string },
      ])
    );
  }

  const initialContent: ContentBlock[] = rawContent.map((block) => {
    if (block.type !== "image") {
      return block;
    }

    const media = inlineMediaMap.get(block.mediaId);

    const url = media
      ? supabase.storage
          .from("article-images")
          .getPublicUrl(media.storage_path).data.publicUrl
      : undefined;

    return {
      ...block,
      ...(url ? { url } : {}),
    };
  });

  let coverImage: CoverImage | null = null;

  if (typedArticle.cover_image_id) {
    const { data: media } = await supabase
      .from("media")
      .select(
        `
          id,
          filename,
          storage_path,
          alt_text,
          caption,
          credit
        `
      )
      .eq("id", typedArticle.cover_image_id)
      .single();

    if (media) {
      const { data: publicUrlData } = supabase.storage
        .from("article-images")
        .getPublicUrl(media.storage_path);

      coverImage = {
        id: media.id,
        filename: media.filename,
        storage_path: media.storage_path,
        alt_text: media.alt_text,
        caption: media.caption,
        credit: media.credit,
        public_url: publicUrlData.publicUrl,
      };
    }
  }

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div>
          <Link href="/admin" className="admin-text-link">
            ← Back to articles
          </Link>

          <p className="admin-eyebrow">PROJECT BIHAR JOURNAL</p>

          <h1>Edit article</h1>

          <p className="admin-description">
            Edit, organise, and prepare this article for publication.
          </p>
        </div>
      </header>

      <section className="admin-content">
        <EditArticleForm
          article={{
            id: typedArticle.id,
            title: typedArticle.title,
            subtitle: typedArticle.subtitle,
            slug: typedArticle.slug,
            author_id: typedArticle.author_id,
            category_id: typedArticle.category_id,
            cover_image_id: typedArticle.cover_image_id,
            status: typedArticle.status,
            content: initialContent,
            published_at: typedArticle.published_at,
            featured: typedArticle.featured ?? false,
            editorial_order: typedArticle.editorial_order ?? 0,
          }}
          coverImage={coverImage}
          authors={(authors ?? []) as Author[]}
          categories={(categories ?? []) as Category[]}
        />
      </section>
    </main>
  );
}
