import Link from "next/link";
import { createClient } from "../../../lib/supabase/server";
import SignOutButton from "../SignOutButton";

type Article = {
  id: string;
  title: string;
  slug: string;
  status: string;
  published_at: string | null;
  author: {
    name: string;
  } | null;
  category: {
    name: string;
  } | null;
  cover_image_id: string | null;
};

function formatDate(value: string | null) {
  if (!value) {
    return "Not published";
  }

  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ArticleTable({
  articles,
}: {
  articles: Article[];
}) {
  if (articles.length === 0) {
    return (
      <div className="admin-message">
        <h3>No articles in this section</h3>

        <p>
          Articles will appear here when they match
          this status.
        </p>
      </div>
    );
  }

  return (
    <div className="admin-table">
      <div className="admin-table-head">
        <span>Title</span>
        <span>Author</span>
        <span>Category</span>
        <span>Cover</span>
        <span>Published</span>
        <span>Actions</span>
      </div>

      {articles.map((article) => (
        <div
          key={article.id}
          className="admin-table-row"
        >
          <div>
            <strong>{article.title}</strong>

            <small>
              /journal/{article.slug}
            </small>
          </div>

          <span>
            {article.author?.name ?? "Unassigned"}
          </span>

          <span>
            {article.category?.name ??
              "Uncategorised"}
          </span>

          <span>
            {article.cover_image_id ? (
              <span
                className="admin-cover-status"
                aria-label="Cover image attached"
                title="Cover image attached"
              >
                Yes
              </span>
            ) : (
              <span
                className="admin-cover-status"
                aria-label="No cover image"
                title="No cover image"
              >
                No
              </span>
            )}
          </span>

          <span>
            {formatDate(article.published_at)}
          </span>

          <div className="admin-row-actions">
            <Link
              href={`/admin/edit/${article.slug}`}
              className="admin-action-link"
            >
              Edit
            </Link>

            <Link
              href={`/journal/${article.slug}`}
              className="admin-action-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              View
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function AdminPage() {
  const supabase = createClient();

  const {
    data: articles,
    error,
  } = await supabase
    .from("articles")
    .select(
      `
        id,
        title,
        slug,
        status,
        published_at,
        cover_image_id,
        author:authors (
          name
        ),
        category:categories (
          name
        )
      `
    )
    .order("created_at", {
      ascending: false,
    });

  const articleList =
    (articles ?? []) as unknown as Article[];

  const drafts = articleList.filter(
    (article) => article.status === "draft"
  );

  const published = articleList.filter(
    (article) => article.status === "published"
  );

  const other = articleList.filter(
    (article) =>
      article.status !== "draft" &&
      article.status !== "published"
  );

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div>
          <p className="admin-eyebrow">
            PROJECT BIHAR JOURNAL
          </p>

          <h1>H-panel</h1>

          <p className="admin-description">
            Write, edit, organise, and publish
            the journal.
          </p>
        </div>

        <div className="admin-header-actions">
          <Link
            href="/admin/new"
            className="admin-new-button"
          >
            + New article
          </Link>

          <SignOutButton />
        </div>
      </header>

      <section className="admin-content">
        {!process.env.ADMIN_EMAILS && (
          <div
            role="alert"
            style={{
              padding: "14px",
              border: "1px solid #d33",
              background: "#fff5f5",
              color: "#a00",
              marginBottom: "24px",
              fontSize: "14px",
              lineHeight: 1.5,
            }}
          >
            <strong>Security notice:</strong>{" "}
            ADMIN_EMAILS is not configured, so any
            authenticated Supabase user can open this
            panel. Add it to .env.local (comma-separated
            list) and redeploy.
          </div>
        )}

        {error ? (
          <div className="admin-message">
            <h3>Could not load articles</h3>

            <p>{error.message}</p>
          </div>
        ) : articleList.length === 0 ? (
          <div className="admin-message">
            <h3>No articles yet</h3>

            <p>
              Create your first article to begin
              building the journal.
            </p>

            <Link
              href="/admin/new"
              className="admin-text-link"
            >
              Create an article →
            </Link>
          </div>
        ) : (
          <>
            {/* =================================================
                OVERVIEW
                ================================================= */}

            <div className="admin-section-header">
              <div>
                <p className="admin-section-label">
                  CONTENT
                </p>

                <h2>Editorial dashboard</h2>
              </div>

              <span className="admin-count">
                {articleList.length}{" "}
                {articleList.length === 1
                  ? "article"
                  : "articles"}
              </span>
            </div>

            {/* =================================================
                DRAFTS
                ================================================= */}

            <section className="admin-article-section">
              <div className="admin-section-header">
                <div>
                  <p className="admin-section-label">
                    WORK IN PROGRESS
                  </p>

                  <h2>Drafts</h2>
                </div>

                <span className="admin-count">
                  {drafts.length}
                </span>
              </div>

              <ArticleTable articles={drafts} />
            </section>

            {/* =================================================
                PUBLISHED
                ================================================= */}

            <section className="admin-article-section">
              <div className="admin-section-header">
                <div>
                  <p className="admin-section-label">
                    LIVE
                  </p>

                  <h2>Published</h2>
                </div>

                <span className="admin-count">
                  {published.length}
                </span>
              </div>

              <ArticleTable articles={published} />
            </section>

            {/* =================================================
                OTHER STATUSES
                ================================================= */}

            {other.length > 0 && (
              <section className="admin-article-section">
                <div className="admin-section-header">
                  <div>
                    <p className="admin-section-label">
                      OTHER
                    </p>

                    <h2>Other statuses</h2>
                  </div>

                  <span className="admin-count">
                    {other.length}
                  </span>
                </div>

                <ArticleTable articles={other} />
              </section>
            )}
          </>
        )}
      </section>
    </main>
  );
}