import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isMaitreyaAdmin } from "./admin-auth";

/*
 * Shared plumbing for admin-only API routes.
 * Auth contract mirrors middleware.ts and the Supabase RLS admin claim.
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
 * Returns a 401 NextResponse when the caller does not have the admin claim;
 * admin; otherwise returns null (and the user, when found).
 */
export async function requireAdmin(
  request: Request
): Promise<NextResponse | null> {
  const supabase = createRequestSupabase(request);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!isMaitreyaAdmin(user)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  return null;
}
