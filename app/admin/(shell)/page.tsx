import Link from "next/link";
import { createClient } from "../../../lib/supabase/server";
import { isMissingSchema } from "../../../lib/supabase/missing-column";
import type { Locale } from "../../../lib/i18n/config";
import type { DashboardRow } from "../../../lib/types";
import DashboardTable from "../components/DashboardTable";
import PublishDueOnLoad from "../components/PublishDueOnLoad";
import { createServiceClient } from "../../../lib/supabase/service";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const supabase = createClient();
  const service = createServiceClient();
  const [confirmedReaders, pendingReaders, failedLetters] = service
    ? await Promise.all([
        service.from("newsletter_subscribers").select("id", { count: "exact", head: true }).eq("status", "confirmed"),
        service.from("newsletter_subscribers").select("id", { count: "exact", head: true }).eq("status", "pending"),
        service.from("newsletter_article_sends").select("article_id", { count: "exact", head: true }).eq("status", "failed"),
      ])
    : [null, null, null];

  const FULL_SELECT = `
        id,
        title,
        subtitle,
        slug,
        status,
        featured,
        editorial_order,
        published_at,
        publish_at,
        view_count,
        author_id,
        category_id,
        cover_image_id
      `;

  const FALLBACK_SELECT = `
        id,
        title,
        subtitle,
        slug,
        status,
        featured,
        editorial_order,
        published_at,
        view_count,
        author_id,
        category_id,
        cover_image_id
      `;

  let rawArticles = null;
  let error = null;

  {
    const full = await supabase
      .from("articles")
      .select(FULL_SELECT)
      .order("created_at", { ascending: false });

    if (full.error) {
      const fallback = await supabase
        .from("articles")
        .select(FALLBACK_SELECT)
        .order("created_at", { ascending: false });

      rawArticles = fallback.data;
      error = fallback.error;
    } else {
      rawArticles = full.data;
    }
  }

  let rows: DashboardRow[] = [];

  if (!error && rawArticles) {
    const base = rawArticles as unknown as Array<
      Omit<DashboardRow, "authorName" | "categoryName" | "coverUrl">
    >;

    const authorIds = Array.from(
      new Set(base.map((r) => r.author_id).filter((v): v is string => Boolean(v)))
    );
    const categoryIds = Array.from(
      new Set(base.map((r) => r.category_id).filter((v): v is string => Boolean(v)))
    );
    const coverIds = Array.from(
      new Set(base.map((r) => r.cover_image_id).filter((v): v is string => Boolean(v)))
    );

    const [authorsRes, categoriesRes, coversRes, transRes] = await Promise.all([
      authorIds.length
        ? supabase.from("authors").select("id, name").in("id", authorIds)
        : Promise.resolve({ data: [] as unknown }),
      categoryIds.length
        ? supabase.from("categories").select("id, name").in("id", categoryIds)
        : Promise.resolve({ data: [] as unknown }),
      coverIds.length
        ? supabase.from("media").select("id, storage_path").in("id", coverIds)
        : Promise.resolve({ data: [] as unknown }),
      supabase
        .from("article_translations")
        .select("article_id, locale, status"),
    ]);

    const translationMap = new Map<
      string,
      Partial<Record<Locale, "draft" | "published">>
    >();
    if (!transRes.error && transRes.data) {
      for (const tRow of transRes.data as Array<{
        article_id: string;
        locale: Locale;
        status: "draft" | "published";
      }>) {
        const entry = translationMap.get(tRow.article_id) ?? {};
        entry[tRow.locale] = tRow.status;
        translationMap.set(tRow.article_id, entry);
      }
    } else if (transRes.error && !isMissingSchema(transRes.error)) {
      console.error("Failed to load translation statuses:", transRes.error.message);
    }

    const authorNames = new Map(
      ((authorsRes.data ?? []) as Array<{ id: string; name: string }>).map(
        (a) => [a.id, a.name]
      )
    );
    const categoryNames = new Map(
      ((categoriesRes.data ?? []) as Array<{ id: string; name: string }>).map(
        (c) => [c.id, c.name]
      )
    );
    const coverUrls = new Map(
      ((coversRes.data ?? []) as Array<{ id: string; storage_path: string }>).map(
        (m) => [
          m.id,
          supabase.storage.from("article-images").getPublicUrl(m.storage_path)
            .data.publicUrl,
        ]
      )
    );

    rows = base.map((row) => ({
      ...row,
      authorName: row.author_id
        ? (authorNames.get(row.author_id) ?? "Unassigned")
        : "Unassigned",
      categoryName: row.category_id
        ? (categoryNames.get(row.category_id) ?? null)
        : null,
      coverUrl: row.cover_image_id
        ? (coverUrls.get(row.cover_image_id) ?? null)
        : null,
      translationStatuses: translationMap.get(row.id) ?? {
        en: row.status === "published" ? "published" : "draft",
      },
    }));
  }

  return (
    <div className="pj-page pj-page-wide">
      <PublishDueOnLoad />
      <header className="pj-page-head pj-dash-head">
        <div>
          <p className="admin-eyebrow">MAITREYA EDITORIAL</p>

          <h1>Articles</h1>

          <p className="pj-page-sub">
            Write, organise and publish the journal.
          </p>
        </div>

        <div className="pj-dash-actions">
          <Link href="/admin/new" className="btn-primary">
            + New article
          </Link>
        </div>
      </header>

      {confirmedReaders && pendingReaders && failedLetters &&
        !confirmedReaders.error && !pendingReaders.error && !failedLetters.error && (
        <p className="pj-delivery-line" role="status">
          <span>The letter</span>
          {confirmedReaders.count ?? 0} confirmed reader{confirmedReaders.count === 1 ? "" : "s"}
          {Boolean(pendingReaders.count) && ` · ${pendingReaders.count} awaiting confirmation`}
          {Boolean(failedLetters.count) && ` · ${failedLetters.count} delivery issue${failedLetters.count === 1 ? "" : "s"} — use “Check / retry letter” on the article`}
        </p>
      )}

      {error && !rawArticles ? (
        <div className="admin-message">
          <h3>Could not load articles</h3>

          <p>{error.message}</p>
        </div>
      ) : (
        <DashboardTable rows={rows} />
      )}
    </div>
  );
}
