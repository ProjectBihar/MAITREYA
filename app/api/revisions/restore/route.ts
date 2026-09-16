import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createRequestSupabase, requireAdmin } from "../../../../lib/admin-api";

/*
 * POST /api/revisions/restore  { revisionId }
 *
 * Restores a revision's title/subtitle/content onto its article.
 * The CURRENT live state is snapshotted first (origin "pre-restore"),
 * so a restore is itself always undoable via the same panel.
 */

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  let body: { revisionId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  if (!body.revisionId) {
    return NextResponse.json(
      { error: "revisionId required" },
      { status: 400 }
    );
  }

  const supabase = createRequestSupabase(request);

  // 1. Load the target revision + its article id.
  const { data: revision, error: revError } = await supabase
    .from("article_revisions")
    .select("id, article_id, title, subtitle, content")
    .eq("id", body.revisionId)
    .single();

  if (revError || !revision) {
    return NextResponse.json({ error: "revision not found" }, { status: 404 });
  }

  // 2. Snapshot current live state (pre-restore) — restore is undoable.
  const { data: current, error: currentError } = await supabase
    .from("articles")
    .select("title, subtitle, content, updated_at")
    .eq("id", revision.article_id)
    .single();

  if (currentError || !current) {
    return NextResponse.json(
      { error: currentError?.message ?? "current article not found" },
      { status: 500 }
    );
  }

  const { error: snapshotError } = await supabase
    .from("article_revisions")
    .insert({
      article_id: revision.article_id,
      title: current.title,
      subtitle: current.subtitle,
      content: current.content,
      origin: "pre-restore",
    });

  if (snapshotError) {
    return NextResponse.json(
      { error: "Could not create the safety snapshot; restore was cancelled." },
      { status: 500 }
    );
  }

  // 3. Apply the revision.
  const { data: updated, error: applyError } = await supabase
    .from("articles")
    .update({
      title: revision.title,
      subtitle: revision.subtitle,
      content: revision.content,
    })
    .eq("id", revision.article_id)
    .eq("updated_at", current.updated_at)
    .select("slug")
    .maybeSingle();

  if (applyError || !updated) {
    return NextResponse.json(
      { error: applyError?.message ?? "The article changed while restoring. Reload and review the newer version before retrying." },
      { status: applyError ? 500 : 409 }
    );
  }

  // 4. Invalidate public caches immediately.
  const slug = (updated as { slug: string }).slug;
  for (const p of ["/", "/journal", `/journal/${slug}`]) {
    revalidatePath(p);
  }

  return NextResponse.json({ ok: true, slug });
}
