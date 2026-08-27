import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { createPublicClient } from "../lib/supabase/public";
import type { Author, Category, Media, ArticleWithData } from "../lib/types";
import { authorPublicSlug } from "../lib/author-url";
import { BASE_URL, SITE_NAME } from "../lib/site";
import { serializeJsonLd } from "../lib/json-ld";
import { fetchStoryCards } from "../lib/stories";
import Footer from "./components/Footer";
import PublicHeader from "./components/PublicHeader";
import NewsletterForm from "./components/NewsletterForm";
import HomeStoryFeed from "./components/HomeStoryFeed";

export const revalidate = 60;

const PER_PAGE = 12;

export const metadata: Metadata = {
  title: "MAITREYA — Ideas, evidence, and stories for Bihar",
  description:
    "A serious, world-class home for long-form ideas about Bihar's future. Essays, reportage, and argument that treat the state's trajectory with intellectual seriousness.",
  openGraph: {
    title: "MAITREYA",
    description:
      "Ideas, evidence, and stories for Bihar's next chapter.",
    url: BASE_URL,
    siteName: "MAITREYA",
    type: "website",
  },
  alternates: {
    canonical: BASE_URL,
  },
};

function makePublicUrl(
  supabase: ReturnType<typeof createPublicClient>,
  storagePath: string | null
) {
  if (!storagePath) {
    return null;
  }

  const { data } = supabase.storage
    .from("article-images")
    .getPublicUrl(storagePath);

  return data.publicUrl;
}

export default async function Home() {
  const supabase = createPublicClient();

  const articleSelect = `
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

  const { data: leadRow, error: leadError } = await supabase
    .from("articles")
    .select(articleSelect)
    .eq("status", "published")
    .order("featured", { ascending: false })
    .order("editorial_order", { ascending: true })
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();

  if (leadError) {
    console.error("Failed to load lead article:", leadError);

    return (
      <main id="main-content">
        <PublicHeader />

        <section className="publication-width">
          <div style={{ padding: "120px 0", textAlign: "center" }}>
            <p className="kicker">MAITREYA</p>
            <h1>Unable to load the Journal.</h1>
            <p>Please try again shortly.</p>
          </div>
        </section>
      </main>
    );
  }

  let leadArticle: ArticleWithData | null = null;

  if (leadRow) {
    const authorId = leadRow.author_id as string | null;
    const categoryId = leadRow.category_id as string | null;
    const coverImageId = leadRow.cover_image_id as string | null;

    const [{ data: author }, { data: category }, { data: coverImage }] =
      await Promise.all([
        authorId
          ? supabase.from("authors").select("id, name, slug").eq("id", authorId).maybeSingle()
          : Promise.resolve({ data: null }),
        categoryId
          ? supabase.from("categories").select("id, name").eq("id", categoryId).maybeSingle()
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

    leadArticle = {
      ...(leadRow as ArticleWithData),
      authorName: typedAuthor?.name ?? "MAITREYA",
      authorSlug: typedAuthor
        ? authorPublicSlug({ slug: typedAuthor.slug, name: typedAuthor.name })
        : "maitreya",
      categoryName: typedCategory?.name ?? "Bihar’s Future",
      coverImageUrl: makePublicUrl(supabase, typedCover?.storage_path ?? null),
      coverImageAlt: typedCover?.alt_text ?? (leadRow.title as string),
    };
  }

  const { stories, total } = await fetchStoryCards({
    supabase,
    page: 1,
    perPage: PER_PAGE,
    excludeArticleId: leadArticle?.id,
  });

  return (
    <main id="main-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: SITE_NAME,
            url: BASE_URL,
            description:
              "Ideas, evidence, and stories for Bihar's next chapter.",
          }),
        }}
      />

      <PublicHeader />

      {leadArticle && (
        <section className="lead-story publication-width">
          <article className="lead-copy">
            <p className="kicker">
              FEATURE · {leadArticle.categoryName.toUpperCase()}
            </p>

            <h1>
              <Link href={`/journal/${leadArticle.slug}`}>
                {leadArticle.title}
              </Link>
            </h1>

            <p className="lead-byline">
              BY{" "}
              <Link href={`/authors/${leadArticle.authorSlug}`}>
                {leadArticle.authorName.toUpperCase()}
              </Link>
            </p>

            <p className="lead-summary">
              {leadArticle.subtitle ??
                "Ideas, evidence, and stories for Bihar’s next chapter."}
            </p>
          </article>

          <Link
            className="lead-art"
            href={`/journal/${leadArticle.slug}`}
            aria-label={`Read ${leadArticle.title}`}
          >
            {leadArticle.coverImageUrl && (
              <Image
                src={leadArticle.coverImageUrl}
                alt={leadArticle.coverImageAlt}
                fill
                priority
                sizes="(max-width: 900px) 100vw, 720px"
                style={{ objectFit: "cover" }}
              />
            )}

            {!leadArticle.coverImageUrl && <span>MAITREYA</span>}
          </Link>
        </section>
      )}

      <HomeStoryFeed
        initialStories={stories}
        total={total}
        excludeArticleId={leadArticle?.id}
      />

      <section className="newsletter newsletter-quiet" id="letter">
        <p>THE LETTER</p>

        <h2>A thoughtful dispatch from Bihar.</h2>

        <NewsletterForm />
      </section>

      <Footer />
    </main>
  );
}
