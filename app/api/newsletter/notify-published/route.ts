import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/admin-api";
import { notifyArticlePublished } from "../../../../lib/newsletter/notify-publish";

/**
 * POST /api/newsletter/notify-published
 * Admin-gated send-on-publish (idempotent per article).
 */
export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { articleId } = await request.json();

    if (!articleId || typeof articleId !== "string") {
      return NextResponse.json({ error: "articleId required." }, { status: 400 });
    }

    const result = await notifyArticlePublished(articleId);

    return NextResponse.json(result, {
      status: result.failed > 0 ? 503 : 200,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
