import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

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
   * Authorization: an authenticated session alone is not enough.
   * When ADMIN_EMAILS is configured, only those addresses may
   * enter /admin. When it is NOT configured, authenticated users
   * are still allowed (to avoid locking out a fresh setup), but
   * every request logs a warning until the variable is set.
   */
  const adminEmails = (
    process.env.ADMIN_EMAILS ?? ""
  )
    .split(",")
    .map((email) =>
      email.trim().toLowerCase()
    )
    .filter(Boolean);

  if (adminEmails.length === 0) {
    console.warn(
      "[security] ADMIN_EMAILS is not set. Any authenticated Supabase user can currently access /admin."
    );
  }

  const userEmail = user?.email
    ? user.email.toLowerCase()
    : null;

  const isAuthorizedAdmin =
    Boolean(user) &&
    (adminEmails.length === 0 ||
      (userEmail !== null &&
        adminEmails.includes(userEmail)));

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