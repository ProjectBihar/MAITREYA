import { notFound } from "next/navigation";
import { createPublicClient } from "../../../../lib/supabase/public";
import { renderArticleContent } from "../../../../lib/render-content";
import { getPublishedArticle } from "../../../../lib/public-article";
import ShareButtons from "../../../components/ShareButtons";

export default async function ArticleBody({ slug }: { slug: string }) {
  const article = await getPublishedArticle(slug);

  if (!article) {
    notFound();
  }

  const supabase = createPublicClient();
  const renderedContent = await renderArticleContent(article.content, supabase);

  return (
    <>
      <article id="article-content" tabIndex={-1} className="article-body">
        {renderedContent ? (
          renderedContent
        ) : (
          <p className="intro-paragraph">
            This article is being prepared for publication.
          </p>
        )}
      </article>

      <ShareButtons slug={article.slug} title={article.title} />
    </>
  );
}
