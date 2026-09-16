import Link from "next/link";
import { notFound } from "next/navigation";
import { createPublicClient } from "../../../../lib/supabase/public";
import { renderArticleContentSplit } from "../../../../lib/render-content";
import { getPublishedArticle } from "../../../../lib/public-article";
import { getAuthorById, type PublicAuthor } from "../../../../lib/authors";
import { authorPublicPath } from "../../../../lib/author-url";
import ShareButtons from "../../../components/ShareButtons";

function AuthorBioText({
  author,
  bioText,
}: {
  author: PublicAuthor;
  bioText: string;
}) {
  const href = authorPublicPath(author);
  const name = author.name;

  if (bioText.toLowerCase().startsWith(name.toLowerCase())) {
    const rest = bioText.slice(name.length);

    return (
      <p className="article-author-bio-text">
        <Link href={href}>{name}</Link>
        {rest}
      </p>
    );
  }

  return <p className="article-author-bio-text">{bioText}</p>;
}

export default async function ArticleBody({ slug }: { slug: string }) {
  const article = await getPublishedArticle(slug);

  if (!article) {
    notFound();
  }

  const supabase = createPublicClient();
  const author = article.author_id
    ? await getAuthorById(supabase, article.author_id)
    : null;

  const { opening, rest } = article.content
    ? await renderArticleContentSplit(article.content, supabase)
    : { opening: null, rest: null };

  const bioText = author?.bio?.trim() ?? "";
  const showBioAside = Boolean(bioText && opening);

  return (
    <>
      <article id="article-content" tabIndex={-1} className="article-body">
        {showBioAside && author ? (
          <div className="article-opening-row">
            <div className="article-opening-text">{opening}</div>
            <aside className="article-author-bio" aria-label="About the author">
              <AuthorBioText author={author} bioText={bioText} />
            </aside>
          </div>
        ) : (
          opening
        )}

        {rest}

        {bioText && author && (
          <aside
            className="article-author-bio-inline"
            aria-label="About the author"
          >
            <p className="article-author-bio-label">About the author</p>
            <AuthorBioText author={author} bioText={bioText} />
          </aside>
        )}

        {!opening && !rest && (
          <p className="intro-paragraph">
            This article is being prepared for publication.
          </p>
        )}
      </article>

      <ShareButtons slug={article.slug} title={article.title} />
    </>
  );
}
