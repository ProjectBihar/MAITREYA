import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

/*
 * Newsletter subscription API route.
 *
 * Architecture: stores signups in newsletter_subscribers table.
 * Dormant mode: no email provider is wired. When you activate a
 * provider (Brevo, Resend, Postmark), add the sending logic here
 * and flip NEWSLETTER_ACTIVE=true in .env.local.
 *
 * RLS: the anon key can INSERT (per migration 0004 policy).
 * No SELECT for anon — subscriber lists are admin-only.
 */

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (
      !email ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    const supabase = createClient();

    const { error } = await supabase
      .from("newsletter_subscribers")
      .insert({ email: normalizedEmail });

    if (error) {
      // Unique constraint violation = already subscribed
      if (error.code === "23505") {
        return NextResponse.json(
          {
            message:
              "You're already on the list. Welcome back.",
          },
          { status: 200 }
        );
      }

      console.error("Newsletter signup error:", error);
      return NextResponse.json(
        {
          error:
            "Something went wrong. Please try again shortly.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        message:
          "You're on the list. Watch your inbox for your first dispatch.",
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 }
    );
  }
}
