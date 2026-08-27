import Link from "next/link";
import Image from "next/image";
import type { ArticleWithData } from "../../lib/types";

export default function HomeLead({ article }: { article: ArticleWithData }) {
  return (
    <section className="lead-story publication-width">
      <article className="lead-copy">
        <p className="kicker">
          FEATURE · {article.categoryName.toUpperCase()}
        </p>

        <h1>
          <Link href={`/journal/${article.slug}`}>{article.title}</Link>
        </h1>

        <p className="lead-byline">
          BY{" "}
          <Link href={`/authors/${article.authorSlug}`}>
            {article.authorName.toUpperCase()}
          </Link>
        </p>

        <p className="lead-summary">
          {article.subtitle ??
            "Ideas, evidence, and stories for Bihar’s next chapter."}
        </p>
      </article>

      <Link
        className="lead-art"
        href={`/journal/${article.slug}`}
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
      </Link>
    </section>
  );
}
