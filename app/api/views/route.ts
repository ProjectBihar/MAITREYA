import { NextResponse } from "next/server";
import { createPublicClient } from "../../../lib/supabase/public";
import { isLikelyBotUserAgent } from "../../../lib/bot-user-agent";
import { isValidArticleSlug } from "../../../lib/most-read";
import { hashViewerKey } from "../../../lib/view-key";
import {
  clientIpFromRequest,
  isViewRateLimited,
} from "../../../lib/newsletter/rate-limit";

/*
 * POST /api/views { slug }
 *
 * Records at most one view per hashed reader per UTC day (migration 0009).
 * Counting is disabled safely when the privacy secret/migration is absent.
 */

export async function POST(request: Request) {
  try {
    const userAgent = request.headers.get("user-agent");
    if (isLikelyBotUserAgent(userAgent)) {
      return NextResponse.json({ ok: true, skipped: "bot" }, { status: 200 });
    }

    const ip = clientIpFromRequest(request);
    if (isViewRateLimited(ip)) {
      return NextResponse.json({ ok: true, skipped: "rate" }, { status: 200 });
    }

    const { slug } = await request.json();

    if (!slug || typeof slug !== "string" || !isValidArticleSlug(slug.trim())) {
      return NextResponse.json({ error: "slug required" }, { status: 400 });
    }

    const normalizedSlug = slug.trim();
    const day = new Date().toISOString().slice(0, 10);
    const viewerKey = hashViewerKey(
      ip,
      userAgent ?? "unknown",
      normalizedSlug,
      day
    );
    if (!viewerKey) {
      return NextResponse.json(
        { ok: true, skipped: "view-secret-not-configured" },
        { status: 200 }
      );
    }
    const supabase = createPublicClient();

    const recorded = await supabase.rpc("record_article_view", {
      p_slug: normalizedSlug,
      p_viewer_key: viewerKey,
    });

    if (!recorded.error) {
      return NextResponse.json({
        ok: true,
        counted: recorded.data === true,
      });
    }

    console.error("record_article_view failed", recorded.error);
    return NextResponse.json({ ok: false, counted: false }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "invalid request" }, { status: 400 });
  }
}
