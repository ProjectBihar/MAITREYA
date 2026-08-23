import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

/*
 * Shared plumbing for admin-only API routes.
 * Auth contract mirrors middleware.ts: session required; when
 * ADMIN_EMAILS is set the session email must be allowlisted.
 */

function parseCookieHeader(header: string | null) {
  return (
    header
      ?.split(";")
      .map((c) => {
        const [name, ...rest] = c.trim().split("=");
        return { name, value: rest.join("=") };
      }) ?? []
  );
}

export function createRequestSupabase(request: Request) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return parseCookieHeader(request.headers.get("cookie"));
        },
        setAll() {
          /* read-only request context */
        },
      },
    }
  );
}

/**
 * Returns a 401 NextResponse when the caller is not an allowlisted
 * admin; otherwise returns null (and the user, when found).
 */
export async function requireAdmin(
  request: Request
): Promise<NextResponse | null> {
  const supabase = createRequestSupabase(request);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const email = user?.email?.toLowerCase() ?? null;

  if (
    !user ||
    (adminEmails.length > 0 && (!email || !adminEmails.includes(email)))
  ) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  return null;
}
