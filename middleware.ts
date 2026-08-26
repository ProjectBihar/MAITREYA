import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isAllowlistedAdmin } from "./lib/admin-auth";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request,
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
            request,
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

  /*
   * Authorization: session + email on ADMIN_EMAILS allowlist.
   * Fail-closed when ADMIN_EMAILS is unset (see lib/admin-auth.ts).
   */
  const isAuthorizedAdmin = isAllowlistedAdmin(user);

  const pathname = request.nextUrl.pathname;

  const isAdminRoute =
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  const isLoginRoute =
    pathname === "/admin/login";

  const isPasswordResetRoute =
    pathname === "/admin/reset-password";

  if (
    isAdminRoute &&
    !isLoginRoute &&
    !isPasswordResetRoute &&
    !isAuthorizedAdmin
  ) {
    const blockedUrl =
      request.nextUrl.clone();

    blockedUrl.pathname = "/admin/login";
    blockedUrl.search = "";
    blockedUrl.searchParams.set(
      "next",
      pathname
    );

    if (user) {
      blockedUrl.searchParams.set(
        "denied",
        "1"
      );
    }

    return NextResponse.redirect(
      blockedUrl
    );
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
  matcher: ["/admin/:path*"],
};