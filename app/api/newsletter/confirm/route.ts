import { NextResponse } from "next/server";
import { createServiceClient } from "../../../../lib/supabase/service";
import { BASE_URL } from "../../../../lib/site";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(`${BASE_URL}/newsletter/confirmed?error=1`);
  }

  const supabase = createServiceClient();
  if (!supabase) {
    return NextResponse.redirect(`${BASE_URL}/newsletter/confirmed?error=1`);
  }

  const { data: row, error } = await supabase
    .from("newsletter_subscribers")
    .select("id, status")
    .eq("confirm_token", token)
    .maybeSingle();

  if (error || !row) {
    return NextResponse.redirect(`${BASE_URL}/newsletter/confirmed?error=1`);
  }

  if (row.status === "unsubscribed") {
    return NextResponse.redirect(`${BASE_URL}/newsletter/confirmed?error=1`);
  }

  if (row.status !== "confirmed") {
    const { data: confirmed, error: updateError } = await supabase
      .from("newsletter_subscribers")
      .update({
        status: "confirmed",
        confirmed_at: new Date().toISOString(),
        confirm_token: null,
      })
      .eq("id", row.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();
    if (updateError || !confirmed) {
      return NextResponse.redirect(`${BASE_URL}/newsletter/confirmed?error=1`);
    }
  }

  return NextResponse.redirect(`${BASE_URL}/newsletter/confirmed`);
}
