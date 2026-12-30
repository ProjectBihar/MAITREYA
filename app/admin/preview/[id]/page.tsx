import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import { isMissingColumn, isMissingSchema } from "../../../../lib/supabase/missing-column";
import { renderArticleContentSplit } from "../../../../lib/render-content";
import { readingTimeMinutes } from "../../../../lib/content-model";
import { authorPublicPath } from "../../../../lib/author-url";
import { getRailBio, AuthorBioText } from "../../../../lib/article-bio";
import { fetchRelatedStories } from "../../../../lib/related-stories";
import {
  TRANSLATION_PUBLIC_SELECT,
  extractTranslationCredit,
  parsePullQuotes,
} from "../../../../lib/translations";
import {
  DEFAULT_LOCALE,
  LOCALE_META,
  formatArticleFormatLocalized,
  formatDate,
  formatReadTime,
  isLocale,
  pickLocalizedField,
  t,
  type Locale,
} from "../../../../lib/i18n";
import type { Article, ArticleTranslation } from "../../../../lib/types";
import type { PublicAuthor } from "../../../../lib/authors";
import ShareButtons from "../../../components/ShareButtons";
import NewsletterForm from "../../../components/NewsletterForm";
import StoryGrid from "../../../components/StoryGrid";
import ReadingProgress from "../../../components/ReadingProgress";
import Footer from "../../../components/Footer";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PreviewPageProps = {
  params: { id: string };
  searchParams: { lang?: string };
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

export default async function ArticlePreviewPage({
  params,
  searchParams,
}: PreviewPageProps) {
  const requestedLocale: Locale = isLocale(searchParams.lang)
    ? searchParams.lang
    : DEFAULT_LOCALE;
  const supabase = createClient();

  const { data: article, error: articleError } = await supabase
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
        format,
        corrected_note,
        updated_at
      `
    )
    .eq("id", params.id)
    .single();

  if (articleError || !article) {
    notFound();
  }

  const typedArticle = article as Article;

  let translation: ArticleTranslation | null = null;
  {
    const { data: transData, error: transError } = await supabase
      .from("article_translations")
      .select(TRANSLATION_PUBLIC_SELECT)
      .eq("article_id", typedArticle.id)
      .eq("locale", requestedLocale)
      .maybeSingle();

    if (!transError && transData) {
      translation = transData as unknown as ArticleTranslation;
    } else if (transError && !isMissingSchema(transError)) {
      throw transError;
    }
  }

  const title = translation?.title?.trim() || typedArticle.title;
  const subtitle = translation ? translation.summary : typedArticle.subtitle;
  const body = translation ? translation.body : typedArticle.content;
  const correctedNote = translation
    ? translation.corrected_note
    : typedArticle.corrected_note;
  const pullQuotes = translation ? parsePullQuotes(translation.pull_quotes) : [];
  const translationCredit = extractTranslationCredit(translation);
  const effectiveStatus = translation?.status ?? typedArticle.status;
  const isFallbackEnglish = requestedLocale !== "en" && !translation;
  const contentLocale: Locale = isFallbackEnglish ? "en" : requestedLocale;

  const [{ data: author }, categoryRes] = await Promise.all([
    typedArticle.author_id
      ? (async () => {
          const first = await supabase
            .from("authors")
            .select(
              "id, name, bio, short_bio, bio_mai, bio_bho, bio_mag, short_bio_mai, short_bio_bho, short_bio_mag, avatar_url, slug"
            )
            .eq("id", typedArticle.author_id)
            .single();
          if (isMissingColumn(first.error)) {
            return supabase
              .from("authors")
              .select("id, name, bio, short_bio, avatar_url, slug")
              .eq("id", typedArticle.author_id)
              .single();
          }
          return first;
        })()
      : Promise.resolve({ data: null }),
    typedArticle.category_id
      ? (async () => {
          const first = await supabase
            .from("categories")
            .select("id, name, name_mai, name_bho, name_mag, slug")
            .eq("id", typedArticle.category_id)
            .single();
          if (isMissingColumn(first.error)) {
            return supabase
              .from("categories")
              .select("id, name, slug")
              .eq("id", typedArticle.category_id)
              .single();
          }
          return first;
        })()
      : Promise.resolve({ data: null }),
  ]);

  const typedAuthor = (author ?? null) as PublicAuthor | null;
  const categoryName =
    pickLocalizedField(
      categoryRes.data as unknown as Record<string, unknown> | null,
      "name",
      requestedLocale
    ) ?? t(requestedLocale, "home.defaultSection");
  const authorName = typedAuthor?.name ?? "MAITREYA";
  const formatLabel = formatArticleFormatLocalized(
    typedArticle.format,
    requestedLocale
  );

  let coverImage: CoverImage | null = null;
  const coverImageId = typedArticle.cover_image_id ?? null;

  if (coverImageId) {
    const { data: media } = await supabase
      .from("media")
      .select("id, filename, storage_path, alt_text, caption, credit")
      .eq("id", coverImageId)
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

  const coverCaption =
    translation?.image_caption?.trim() || coverImage?.caption || null;

  const { opening, rest } = body
    ? await renderArticleContentSplit(body, supabase, requestedLocale)
    : { opening: null, rest: null };

  const readMinutes = readingTimeMinutes(body);
  const publishedLabel = typedArticle.published_at
    ? formatDate(typedArticle.published_at, requestedLocale, "long")
    : null;
  const correctionDate = (translation?.updated_at ?? typedArticle.updated_at)
    ? formatDate(
        translation?.updated_at ?? typedArticle.updated_at,
        requestedLocale,
        "long"
      )
    : null;

  const rail = typedAuthor
    ? getRailBio(typedAuthor, requestedLocale)
    : { text: "", truncated: false };
  const railText = rail.text;
  const showBioAside = Boolean(railText && opening);

  const moreStories = await fetchRelatedStories(
    { id: typedArticle.id, category_id: typedArticle.category_id },
    requestedLocale
  );

  const rightsLabel =
    translationCredit?.rightsStatus === "public_domain"
      ? t(requestedLocale, "credit.rightsPublicDomain")
      : translationCredit?.rightsStatus === "permission_received"
        ? t(requestedLocale, "credit.rightsPermissionReceived")
        : null;

  return (
    <main id="main-content">
      <div className="admin-preview-banner">
        Preview {"\u00B7"} {LOCALE_META[requestedLocale].englishName} ({requestedLocale.toUpperCase()}) {"\u00B7"} {effectiveStatus}
      </div>

      <ReadingProgress />

      <header className="publication-header">
        <span className="header-spacer" aria-hidden="true" />

        <Link
          href={`/admin/edit/${typedArticle.slug}`}
          className="publication-logo"
          aria-label="Back to article editor"
        >
          MAITREYA
        </Link>

        <div className="publication-actions">
          <Link href={`/admin/edit/${typedArticle.slug}`}>
            Back to editor
          </Link>
        </div>
      </header>

      <section className="article-intro publication-width">
        <div className="article-intro-copy">
          <p className="article-stance">
            {formatLabel.toUpperCase()} · {categoryName.toUpperCase()}
          </p>

          {isFallbackEnglish && (
            <p className="article-fallback-note" role="note">
              {t(requestedLocale, "article.fallbackNote", {
                language: LOCALE_META[requestedLocale].label,
              })}
            </p>
          )}

          <h1 lang={contentLocale}>{title}</h1>

          {subtitle && (
            <p className="article-subtitle" lang={contentLocale}>
              {subtitle}
            </p>
          )}

          {correctedNote && (
            <p className="article-correction" lang={contentLocale}>
              <strong>{t(requestedLocale, "article.correction")}</strong> (
              {correctionDate ?? t(requestedLocale, "article.updated")}):{" "}
              {correctedNote}
            </p>
          )}

          <div className="article-meta">
            <p>
              {t(requestedLocale, "home.by")}{" "}
              {typedAuthor ? (
                <Link href={authorPublicPath(typedAuthor)}>
                  {authorName.toUpperCase()}
                </Link>
              ) : (
                authorName.toUpperCase()
              )}
            </p>

            {publishedLabel && typedArticle.published_at && (
              <p>
                <time dateTime={typedArticle.published_at}>
                  {publishedLabel}
                </time>
              </p>
            )}

            <p aria-label={t(requestedLocale, "article.readingTimeAria")}>
              {formatReadTime(readMinutes, requestedLocale)}
            </p>
          </div>

          {translationCredit && (
            <aside
              className="article-translation-credit"
              aria-label={t(requestedLocale, "credit.heading")}
              lang={contentLocale}
            >
              <p className="article-translation-credit-label">
                {t(requestedLocale, "credit.heading")}
              </p>
              <dl>
                {translationCredit.originalTitle && (
                  <>
                    <dt>{t(requestedLocale, "credit.originalTitle")}</dt>
                    <dd>{translationCredit.originalTitle}</dd>
                  </>
                )}
                {translationCredit.originalAuthor && (
                  <>
                    <dt>{t(requestedLocale, "credit.originalAuthor")}</dt>
                    <dd>{translationCredit.originalAuthor}</dd>
                  </>
                )}
                {translationCredit.translator && (
                  <>
                    <dt>{t(requestedLocale, "credit.translator")}</dt>
                    <dd>{translationCredit.translator}</dd>
                  </>
                )}
                {translationCredit.sourceUrl && (
                  <>
                    <dt>{t(requestedLocale, "credit.source")}</dt>
                    <dd>
                      <a
                        href={translationCredit.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {translationCredit.sourceUrl}
                      </a>
                    </dd>
                  </>
                )}
                {rightsLabel && (
                  <>
                    <dt>{t(requestedLocale, "credit.rights")}</dt>
                    <dd>{rightsLabel}</dd>
                  </>
                )}
              </dl>
            </aside>
          )}
        </div>

        <div className="article-art-column">
          <div className="article-art">
            {coverImage ? (
              <Image
                src={coverImage.public_url}
                alt={coverImage.alt_text ?? title}
                fill
                priority
                sizes="(max-width: 900px) 100vw, 900px"
                style={{ objectFit: "cover" }}
              />
            ) : (
              <span>{"MAITREYA \u00b7 2026"}</span>
            )}
          </div>

          {coverImage && (coverCaption || coverImage.credit) && (
            <div className="article-image-meta article-intro-meta">
              <span className="article-image-caption" lang={contentLocale}>
                {coverCaption ?? ""}
              </span>
              <span className="article-image-credit">
                {coverImage.credit ?? ""}
              </span>
            </div>
          )}
        </div>
      </section>

      <article
        id="article-content"
        tabIndex={-1}
        className="article-body"
        lang={contentLocale}
      >
        {showBioAside && typedAuthor ? (
          <div className="article-opening-row">
            <div className="article-opening-text">{opening}</div>
            <aside
              className="article-author-bio"
              aria-label={t(requestedLocale, "article.aboutAuthor")}
              lang={requestedLocale}
            >
              <AuthorBioText
                author={typedAuthor}
                bioText={railText}
                truncated={rail.truncated}
                locale={requestedLocale}
              />
            </aside>
          </div>
        ) : (
          opening
        )}

        {pullQuotes.length > 0 && (
          <section
            className="article-pull-quotes"
            aria-label={t(requestedLocale, "article.pullQuotes")}
          >
            {pullQuotes.map((quote, idx) => (
              <blockquote key={idx} className="article-pull-quote">
                {quote}
              </blockquote>
            ))}
          </section>
        )}

        {rest}

        {railText && typedAuthor && (
          <aside
            className="article-author-bio-inline"
            aria-label={t(requestedLocale, "article.aboutAuthor")}
            lang={requestedLocale}
          >
            <p className="article-author-bio-label">
              {t(requestedLocale, "article.aboutAuthor")}
            </p>
            <AuthorBioText
              author={typedAuthor}
              bioText={railText}
              truncated={rail.truncated}
              locale={requestedLocale}
            />
          </aside>
        )}

        {!opening && !rest && (
          <p className="intro-paragraph">
            {t(requestedLocale, "article.preparing")}
          </p>
        )}
      </article>

      <ShareButtons
        slug={typedArticle.slug}
        title={title}
        locale={contentLocale}
      />

      <div className="article-subscribe-divider" aria-hidden="true" />

      <section className="article-subscribe">
        <p className="article-subscribe-label">
          {t(requestedLocale, "newsletter.kicker")}
        </p>
        <h2>{t(requestedLocale, "newsletter.heading")}</h2>
        <NewsletterForm />
      </section>

      {moreStories.length > 0 && (
        <section className="more-stories">
          <h2 className="more-stories-label">
            {t(requestedLocale, "article.moreFrom")}
          </h2>

          <div className="publication-width">
            <StoryGrid
              stories={moreStories}
              emptyMessage=""
              variant="home"
              prefetchCount={3}
              locale={requestedLocale}
            />
          </div>
        </section>
      )}

      <Footer />
    </main>
  );
}
