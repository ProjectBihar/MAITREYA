import { NextResponse } from "next/server";
import { createServiceClient } from "../../../../lib/supabase/service";
import { BASE_URL } from "../../../../lib/site";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(`${BASE_URL}/newsletter/unsubscribed?error=1`);
  }

  const supabase = createServiceClient();
  if (!supabase) {
    return NextResponse.redirect(`${BASE_URL}/newsletter/unsubscribed?error=1`);
  }

  const { data: row, error } = await supabase
    .from("newsletter_subscribers")
    .select("id")
    .eq("unsubscribe_token", token)
    .maybeSingle();

  if (error || !row) {
    return NextResponse.redirect(`${BASE_URL}/newsletter/unsubscribed?error=1`);
  }

  const { data: unsubscribed, error: updateError } = await supabase
    .from("newsletter_subscribers")
    .update({
      status: "unsubscribed",
      unsubscribed_at: new Date().toISOString(),
    })
    .eq("id", row.id)
    .select("id")
    .maybeSingle();

  if (updateError || !unsubscribed) {
    return NextResponse.redirect(`${BASE_URL}/newsletter/unsubscribed?error=1`);
  }

  return NextResponse.redirect(`${BASE_URL}/newsletter/unsubscribed`);
}
