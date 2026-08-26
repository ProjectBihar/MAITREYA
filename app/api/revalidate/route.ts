import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../../../lib/admin-api";

/*
 * POST /api/revalidate { paths: string[] }
 *
 * Admin-only instant cache invalidation. Called fire-and-forget by
 * admin client components after successful writes (publish, unpublish,
 * delete, duplicate) so ISR'd public pages update immediately instead
 * of waiting out the 60s window.
 */

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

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
