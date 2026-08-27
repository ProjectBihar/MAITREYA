import { NextResponse } from "next/server";
import { createPublicClient } from "../../../lib/supabase/public";
import { isLikelyBotUserAgent } from "../../../lib/bot-user-agent";

/*
 * POST /api/views { slug }
 *
 * Records an article view via migration 0002's RPC. Uses the
 * cookie-free public client; the RPC is security-definer and granted
 * to anon, so no session is required.
 */

export async function POST(request: Request) {
  try {
    const userAgent = request.headers.get("user-agent");
    if (isLikelyBotUserAgent(userAgent)) {
      return NextResponse.json({ ok: false, skipped: "bot" }, { status: 200 });
    }

    const { slug } = await request.json();

    if (!slug || typeof slug !== "string") {
      return NextResponse.json(
        { error: "slug required" },
        { status: 400 }
      );
    }

    const supabase = createPublicClient();
    const { error } = await supabase.rpc("increment_article_views", {
      p_slug: slug,
    });

    if (error) {
      // Migration not applied yet — silent by design (D-17 era fallback).
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "invalid request" },
      { status: 400 }
    );
  }
}
