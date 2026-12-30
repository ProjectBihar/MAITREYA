import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "../../../lib/supabase/public";
import { fetchStoryCards } from "../../../lib/stories";
import {
  DEFAULT_LOCALE,
  LANG_COOKIE,
  LANG_QUERY_PARAM,
  isLocale,
} from "../../../lib/i18n/config";

const PER_PAGE = 12;

export async function GET(request: NextRequest) {
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page")) || 1);
  const excludeArticleIds = (request.nextUrl.searchParams.get("exclude") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  const queryLang = request.nextUrl.searchParams.get(LANG_QUERY_PARAM);
  const cookieLang = request.cookies.get(LANG_COOKIE)?.value;
  const locale = isLocale(queryLang)
    ? queryLang
    : isLocale(cookieLang)
      ? cookieLang
      : DEFAULT_LOCALE;

  const supabase = createPublicClient();
  const { stories, total } = await fetchStoryCards({
    supabase,
    page,
    perPage: PER_PAGE,
    excludeArticleIds,
    locale,
  });

  return NextResponse.json(
    {
      stories,
      total,
      page,
      perPage: PER_PAGE,
      hasMore: page * PER_PAGE < total,
      locale,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        Vary: "Cookie",
      },
    }
  );
}
