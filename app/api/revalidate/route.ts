import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "../../../lib/admin-api";

/*
 * POST /api/revalidate { paths: string[], tags?: string[] }
 *
 * Admin-only instant cache invalidation. Called fire-and-forget by
 * admin client components after successful writes (publish, unpublish,
 * delete, duplicate) so ISR'd public pages update immediately instead
 * of waiting out the 60s window.
 */

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { paths, tags } = await request.json();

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

    if (Array.isArray(tags)) {
      for (const tag of tags.slice(0, 10)) {
        if (typeof tag === "string" && tag.trim()) {
          revalidateTag(tag.trim());
        }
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
