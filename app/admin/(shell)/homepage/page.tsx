import { createClient } from "../../../../lib/supabase/server";
import HomepagePicksManager, {
  type HomepagePickArticle,
} from "../../components/HomepagePicksManager";

export const dynamic = "force-dynamic";

export default async function HomepageCurationPage() {
  const supabase = createClient();
  const [{ data: articles, error: articlesError }, { data: picks, error: picksError }] =
    await Promise.all([
      supabase
        .from("articles")
        .select("id, title, slug, published_at")
        .eq("status", "published")
        .order("published_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .order("id", { ascending: false }),
      supabase
        .from("home_editor_picks")
        .select("position, article_id")
        .order("position", { ascending: true }),
    ]);

  const leadArticle = articles?.[0] ?? null;
  const pickableArticles: HomepagePickArticle[] = (articles ?? [])
    .filter((article) => article.id !== leadArticle?.id)
    .map((article) => ({
      id: article.id as string,
      title: article.title as string,
      slug: article.slug as string,
      publishedAt: (article.published_at as string | null) ?? null,
    }));
  const initialPickIds = (picks ?? [])
    .map((pick) => pick.article_id as string)
    .filter((id) => id !== leadArticle?.id);

  return (
    <div className="pj-page">
      <header className="pj-page-head">
        <p className="admin-eyebrow">HOMEPAGE</p>
        <h1>Editor’s Picks</h1>
        <p className="pj-page-sub">
          The newest published article leads automatically, and the story grid runs
          newest-first. Choose three to eight other published articles for Editor’s
          Picks, which appears after the first six story cards.
        </p>
      </header>

      {articlesError || picksError ? (
        <p className="admin-message">
          {articlesError?.message ?? picksError?.message ?? "Could not load homepage curation."}
        </p>
      ) : (
        <HomepagePicksManager
          articles={pickableArticles}
          initialPickIds={initialPickIds}
        />
      )}
    </div>
  );
}
