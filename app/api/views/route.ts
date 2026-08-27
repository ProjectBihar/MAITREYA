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
 * Falls back to increment_article_views when 0009 is not applied yet.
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
    const viewerKey = hashViewerKey(ip, userAgent ?? "unknown");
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

    const fallback = await supabase.rpc("increment_article_views", {
      p_slug: normalizedSlug,
    });

    if (fallback.error) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    return NextResponse.json({ ok: true, counted: true, fallback: true });
  } catch {
    return NextResponse.json({ error: "invalid request" }, { status: 400 });
  }
}
