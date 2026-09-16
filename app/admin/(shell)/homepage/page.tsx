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
        .select("id, title, slug, published_at, featured, editorial_order")
        .eq("status", "published")
        .order("published_at", { ascending: false }),
      supabase
        .from("home_editor_picks")
        .select("position, article_id")
        .order("position", { ascending: true }),
    ]);

  const pickableArticles: HomepagePickArticle[] = (articles ?? [])
    .filter(
      (article) =>
        !(
          Boolean(article.featured) &&
          Number(article.editorial_order) === 1
        )
    )
    .map((article) => ({
      id: article.id as string,
      title: article.title as string,
      slug: article.slug as string,
      publishedAt: (article.published_at as string | null) ?? null,
    }));
  const initialPickIds = (picks ?? []).map((pick) => pick.article_id as string);

  return (
    <div className="pj-page">
      <header className="pj-page-head">
        <p className="admin-eyebrow">HOMEPAGE</p>
        <h1>Editor’s Picks</h1>
        <p className="pj-page-sub">
          Choose three to eight published articles. They appear after the first eight
          homepage stories in the order set here.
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
