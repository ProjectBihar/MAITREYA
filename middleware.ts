import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isMaitreyaAdmin } from "./lib/admin-auth";
import {
  DEFAULT_LOCALE,
  LANG_COOKIE,
  LANG_HEADER,
  LANG_QUERY_PARAM,
  isLocale,
} from "./lib/i18n/config";

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isAdminRoute =
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  // Resolve reader locale: ?lang=xx overrides cookie, default is English.
  const queryLang = request.nextUrl.searchParams.get(LANG_QUERY_PARAM);
  const cookieLang = request.cookies.get(LANG_COOKIE)?.value;
  const resolvedLocale = isLocale(queryLang)
    ? queryLang
    : isLocale(cookieLang)
      ? cookieLang
      : DEFAULT_LOCALE;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LANG_HEADER, resolvedLocale);

  // Fast path for public routes — never hit Supabase Auth on reader requests.
  if (!isAdminRoute) {
    const response = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

    if (isLocale(queryLang)) {
      response.cookies.set(LANG_COOKIE, queryLang, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }

    const existingVary = response.headers.get("Vary");
    if (!existingVary) {
      response.headers.set("Vary", "Cookie");
    } else if (!existingVary.toLowerCase().includes("cookie")) {
      response.headers.set("Vary", `${existingVary}, Cookie`);
    }

    return response;
  }

  let response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({
            request: {
              headers: requestHeaders,
            },
          });

          cookiesToSet.forEach(
            ({ name, value, options }) => {
              response.cookies.set(
                name,
                value,
                options
              );
            }
          );
        },
      },
    }
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthorizedAdmin = isMaitreyaAdmin(user);

  const isLoginRoute = pathname === "/admin/login";
  const isPasswordResetRoute = pathname === "/admin/reset-password";

  if (
    isAdminRoute &&
    !isLoginRoute &&
    !isPasswordResetRoute &&
    !isAuthorizedAdmin
  ) {
    const blockedUrl = request.nextUrl.clone();

    blockedUrl.pathname = "/admin/login";
    blockedUrl.search = "";
    blockedUrl.searchParams.set("next", pathname);

    if (user) {
      blockedUrl.searchParams.set("denied", "1");
    }

    return NextResponse.redirect(blockedUrl);
  }

  if (isLoginRoute && isAuthorizedAdmin) {
    const adminUrl = request.nextUrl.clone();

    adminUrl.pathname = "/admin";
    adminUrl.search = "";

    return NextResponse.redirect(adminUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|rss.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|woff2?|ttf|otf|ico)$).*)",
  ],
};
