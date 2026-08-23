import Link from "next/link";
import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";
import type { DashboardRow } from "../../../lib/types";
import DashboardTable from "../components/DashboardTable";
import SignOutButton from "../SignOutButton";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const supabase = createClient();

  /*
   * Lazy-eval scheduler (Phase 7): every dashboard visit promotes any
   * drafts whose publish_at has passed. ₹0 cron-free — the founder's
   * own routine is the clock.
   */
  let promotedCount = 0;

  try {
    const { data: due } = await supabase
      .from("articles")
      .select("id, slug, title, subtitle, content")
      .eq("status", "draft")
      .not("publish_at", "is", null)
      .lte("publish_at", new Date().toISOString())
      .limit(20);

    for (const row of due ?? []) {
      const r = row as {
        id: string;
        slug: string;
        title: string;
        subtitle: string | null;
        content: unknown;
      };

      const { error: upErr } = await supabase
        .from("articles")
        .update({ status: "published", published_at: new Date().toISOString() })
        .eq("id", r.id);

      if (upErr) continue;

      await supabase.from("article_revisions").insert({
        article_id: r.id,
        title: r.title,
        subtitle: r.subtitle,
        content: r.content,
        origin: "publish",
      });

      promotedCount++;
      revalidatePath(`/journal/${r.slug}`);
    }

    if (promotedCount > 0) {
      revalidatePath("/");
      revalidatePath("/journal");
    }
  } catch {
    /* promotion is best-effort; dashboard must always render */
  }

  /*
   * Full select includes Phase 7 fields. If migration 0005 hasn't been
   * applied yet (no publish_at column), PostgREST rejects the whole
   * query — so fall back to the pre-Phase-7 shape instead of showing
   * an error state.
   */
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

    const [authorsRes, categoriesRes, coversRes] = await Promise.all([
      authorIds.length
        ? supabase.from("authors").select("id, name").in("id", authorIds)
        : Promise.resolve({ data: [] as unknown }),
      categoryIds.length
        ? supabase.from("categories").select("id, name").in("id", categoryIds)
        : Promise.resolve({ data: [] as unknown }),
      coverIds.length
        ? supabase.from("media").select("id, storage_path").in("id", coverIds)
        : Promise.resolve({ data: [] as unknown }),
    ]);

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
    }));
  }

  return (
    <div className="pj-page pj-page-wide">
      <header className="pj-page-head pj-dash-head">
        <div>
          <p className="admin-eyebrow">PROJECT BIHAR JOURNAL</p>

          <h1>Editorial dashboard</h1>

          <p className="pj-page-sub">
            Write, organise and publish the journal.
            {promotedCount > 0 &&
              ` ${promotedCount} scheduled article${promotedCount > 1 ? "s" : ""} just went live.`}
          </p>
        </div>

        <div className="pj-dash-actions">
          <Link href="/admin/new" className="btn-primary">
            + New article
          </Link>

          <SignOutButton />
        </div>
      </header>

      {!process.env.ADMIN_EMAILS && (
        <div
          role="alert"
          className="pj-alert"
        >
          <strong>Security notice:</strong> ADMIN_EMAILS is not configured, so any
          authenticated Supabase user can open this panel. Add it to .env.local and
          redeploy.
        </div>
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
