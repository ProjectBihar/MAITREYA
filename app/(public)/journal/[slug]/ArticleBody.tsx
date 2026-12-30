import { notFound } from "next/navigation";
import { createPublicClient } from "../../../../lib/supabase/public";
import { renderArticleContentSplit } from "../../../../lib/render-content";
import { getPublishedArticle } from "../../../../lib/public-article";
import { getAuthorById } from "../../../../lib/authors";
import { getRailBio, AuthorBioText } from "../../../../lib/article-bio";
import { getRequestLocale } from "../../../../lib/i18n/server";
import { t } from "../../../../lib/i18n";
import ShareButtons from "../../../components/ShareButtons";

export default async function ArticleBody({ slug }: { slug: string }) {
  const locale = getRequestLocale();
  const article = await getPublishedArticle(slug, locale);

  if (!article) {
    notFound();
  }

  const contentLocale = article.translationLocale ?? locale;
  const supabase = createPublicClient();
  const author = article.author_id
    ? await getAuthorById(supabase, article.author_id)
    : null;

  const { opening, rest } = article.content
    ? await renderArticleContentSplit(article.content, supabase, locale)
    : { opening: null, rest: null };

  const rail = author
    ? getRailBio(author, locale)
    : { text: "", truncated: false };
  const railText = rail.text;
  const showBioAside = Boolean(railText && opening);
  const pullQuotes = article.pullQuotes ?? [];

  return (
    <>
      <article
        id="article-content"
        tabIndex={-1}
        className="article-body"
        lang={contentLocale}
      >
        {showBioAside && author ? (
          <div className="article-opening-row">
            <div className="article-opening-text">{opening}</div>
            <aside
              className="article-author-bio"
              aria-label={t(locale, "article.aboutAuthor")}
              lang={locale}
            >
              <AuthorBioText
                author={author}
                bioText={railText}
                truncated={rail.truncated}
                locale={locale}
              />
            </aside>
          </div>
        ) : (
          opening
        )}

        {pullQuotes.length > 0 && (
          <section
            className="article-pull-quotes"
            aria-label={t(locale, "article.pullQuotes")}
          >
            {pullQuotes.map((quote, idx) => (
              <blockquote key={idx} className="article-pull-quote">
                {quote}
              </blockquote>
            ))}
          </section>
        )}

        {rest}

        {railText && author && (
          <aside
            className="article-author-bio-inline"
            aria-label={t(locale, "article.aboutAuthor")}
            lang={locale}
          >
            <p className="article-author-bio-label">
              {t(locale, "article.aboutAuthor")}
            </p>
            <AuthorBioText
              author={author}
              bioText={railText}
              truncated={rail.truncated}
              locale={locale}
            />
          </aside>
        )}

        {!opening && !rest && (
          <p className="intro-paragraph">{t(locale, "article.preparing")}</p>
        )}
      </article>

      <ShareButtons
        slug={article.slug}
        title={article.title}
        locale={contentLocale}
      />
    </>
  );
}
