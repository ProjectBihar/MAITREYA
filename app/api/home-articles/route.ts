import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "../../../lib/supabase/public";
import { fetchStoryCards } from "../../../lib/stories";

const PER_PAGE = 12;

export async function GET(request: NextRequest) {
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page")) || 1);
  const excludeArticleId =
    request.nextUrl.searchParams.get("exclude")?.trim() || undefined;

  const supabase = createPublicClient();
  const { stories, total } = await fetchStoryCards({
    supabase,
    page,
    perPage: PER_PAGE,
    excludeArticleId,
  });

  return NextResponse.json(
    {
      stories,
      total,
      page,
      perPage: PER_PAGE,
      hasMore: page * PER_PAGE < total,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}
