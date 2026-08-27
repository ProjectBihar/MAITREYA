import Image from "next/image";
import PrefetchOnHoverLink from "./PrefetchOnHoverLink";
import { authorPublicPath } from "../../lib/author-url";
import type { ArticleWithData } from "../../lib/types";

export default function HomeLead({ article }: { article: ArticleWithData }) {
  const articleHref = `/journal/${article.slug}`;
  const authorHref = authorPublicPath({
    slug: article.authorSlug,
    name: article.authorName,
  });

  return (
    <section className="lead-story publication-width">
      <article className="lead-copy">
        <p className="kicker">
          FEATURE · {article.categoryName.toUpperCase()}
        </p>

        <h1>
          <PrefetchOnHoverLink href={articleHref} prefetch>
            {article.title}
          </PrefetchOnHoverLink>
        </h1>

        <p className="lead-byline">
          BY{" "}
          {article.authorSlug !== "maitreya" ? (
            <PrefetchOnHoverLink href={authorHref} prefetch={false}>
              {article.authorName.toUpperCase()}
            </PrefetchOnHoverLink>
          ) : (
            article.authorName.toUpperCase()
          )}
        </p>

        <p className="lead-summary">
          {article.subtitle ??
            "Ideas, evidence, and stories for Bihar’s next chapter."}
        </p>
      </article>

      <PrefetchOnHoverLink
        className="lead-art"
        href={articleHref}
        prefetch
        aria-label={`Read ${article.title}`}
      >
        {article.coverImageUrl && (
          <Image
            src={article.coverImageUrl}
            alt={article.coverImageAlt}
            fill
            priority
            sizes="(max-width: 900px) 100vw, 720px"
            style={{ objectFit: "cover" }}
          />
        )}

        {!article.coverImageUrl && <span>MAITREYA</span>}
      </PrefetchOnHoverLink>
    </section>
  );
}
