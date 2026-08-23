import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@supabase/ssr";

/*
 * POST /api/revalidate { paths: string[] }
 *
 * Admin-only instant cache invalidation. Called fire-and-forget by
 * admin client components after successful writes (publish, unpublish,
 * delete, duplicate) so ISR'd public pages update immediately instead
 * of waiting out the 60s window.
 */

export async function POST(request: Request) {
  // ---- Auth: same contract as middleware.ts (ADMIN_EMAILS allowlist)
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.headers
            .get("cookie")
            ?.split(";")
            .map((c) => {
              const [name, ...rest] = c.trim().split("=");
              return { name, value: rest.join("=") };
            }) ?? [];
        },
        setAll() {
          /* read-only context */
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const adminEmails = (
    process.env.ADMIN_EMAILS ?? ""
  )
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const userEmail = user?.email?.toLowerCase() ?? null;

  if (
    !user ||
    (adminEmails.length > 0 &&
      (!userEmail || !adminEmails.includes(userEmail)))
  ) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // ---- Revalidate requested paths
  try {
    const { paths } = await request.json();

    if (!Array.isArray(paths)) {
      return NextResponse.json(
        { error: "paths[] required" },
        { status: 400 }
      );
    }

    for (const p of paths.slice(0, 20)) {
      if (typeof p === "string" && p.startsWith("/")) {
        revalidatePath(p);
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "invalid request" },
      { status: 400 }
    );
  }
}
