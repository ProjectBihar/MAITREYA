import { NextResponse } from "next/server";
import { createRequestSupabase, requireAdmin } from "../../../lib/admin-api";

/*
 * GET /api/revisions?articleId=<uuid>
 * Lists the 12 most recent revisions for an article. Admin-only.
 */

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const articleId = new URL(request.url).searchParams.get("articleId");

  if (!articleId) {
    return NextResponse.json(
      { error: "articleId required" },
      { status: 400 }
    );
  }

  const supabase = createRequestSupabase(request);

  const { data, error } = await supabase
    .from("article_revisions")
    .select("id, title, origin, created_at")
    .eq("article_id", articleId)
    .order("created_at", { ascending: false })
    .limit(12);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ revisions: data ?? [] });
}
