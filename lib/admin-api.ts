import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isAllowlistedAdmin } from "./admin-auth";

/*
 * Shared plumbing for admin-only API routes.
 * Auth contract mirrors middleware.ts (fail-closed allowlist).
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

  if (!isAllowlistedAdmin(user)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  return null;
}
