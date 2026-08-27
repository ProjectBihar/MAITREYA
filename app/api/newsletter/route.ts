import { NextResponse } from "next/server";
import { createServiceClient } from "../../../lib/supabase/service";
import { isNewsletterSendingEnabled } from "../../../lib/newsletter/config";
import { newSubscriberToken } from "../../../lib/newsletter/tokens";
import { sendConfirmEmail } from "../../../lib/newsletter/templates";
import {
  clientIpFromRequest,
  isSubscribeRateLimited,
} from "../../../lib/newsletter/rate-limit";

const GENERIC_OK =
  "Thanks. If this address is not already confirmed, you will receive a short note shortly.";

/*
 * Newsletter subscription — double opt-in when email provider is configured.
 * Always returns the same success message (no email oracle).
 */

export async function POST(request: Request) {
  try {
    const ip = clientIpFromRequest(request);
    if (isSubscribeRateLimited(ip)) {
      return NextResponse.json({ message: GENERIC_OK }, { status: 200 });
    }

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

    const supabase = createServiceClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Newsletter is not configured yet." },
        { status: 503 }
      );
    }

    const { data: existing } = await supabase
      .from("newsletter_subscribers")
      .select("id, status, confirm_token, unsubscribe_token")
      .eq("email", normalizedEmail)
      .maybeSingle();

    const confirmToken = newSubscriberToken();
    const unsubscribeToken = newSubscriberToken();
    const sendingEnabled = isNewsletterSendingEnabled();

    if (existing) {
      if (existing.status === "confirmed") {
        return NextResponse.json({ message: GENERIC_OK }, { status: 200 });
      }

      if (existing.status === "pending") {
        let token = existing.confirm_token as string | null;

        if (!token) {
          token = confirmToken;
          await supabase
            .from("newsletter_subscribers")
            .update({
              confirm_token: token,
              unsubscribe_token: unsubscribeToken,
            })
            .eq("id", existing.id);
        }

        if (sendingEnabled && token) {
          const sent = await sendConfirmEmail(normalizedEmail, token);
          if (!sent) {
            console.error(
              "Newsletter: confirmation email failed for",
              normalizedEmail
            );
          }
        } else if (!sendingEnabled) {
          console.warn(
            "Newsletter: sending disabled — check SUPABASE_SERVICE_ROLE_KEY, NEWSLETTER_FROM, and email provider keys."
          );
        }

        return NextResponse.json({ message: GENERIC_OK }, { status: 200 });
      }

      if (existing.status === "unsubscribed") {
        const { error: rejoinError } = await supabase
          .from("newsletter_subscribers")
          .update({
            status: "pending",
            confirm_token: confirmToken,
            unsubscribe_token: unsubscribeToken,
            subscribed_at: new Date().toISOString(),
            confirmed_at: null,
            unsubscribed_at: null,
          })
          .eq("id", existing.id);

        if (rejoinError) {
          console.error("Newsletter rejoin error:", rejoinError);
          return NextResponse.json(
            { error: "Something went wrong. Please try again shortly." },
            { status: 500 }
          );
        }

        if (sendingEnabled) {
          const sent = await sendConfirmEmail(normalizedEmail, confirmToken);
          if (!sent) {
            console.error(
              "Newsletter: confirmation email failed for",
              normalizedEmail
            );
          }
        }

        return NextResponse.json({ message: GENERIC_OK }, { status: 200 });
      }
    }

    const { error: insertError } = await supabase
      .from("newsletter_subscribers")
      .insert({
        email: normalizedEmail,
        status: "pending",
        confirm_token: confirmToken,
        unsubscribe_token: unsubscribeToken,
      });

    if (insertError) {
      console.error("Newsletter signup error:", insertError);
      return NextResponse.json(
        { error: "Something went wrong. Please try again shortly." },
        { status: 500 }
      );
    }

    if (sendingEnabled) {
      const sent = await sendConfirmEmail(normalizedEmail, confirmToken);
      if (!sent) {
        console.error(
          "Newsletter: confirmation email failed for",
          normalizedEmail
        );
      }
    } else {
      console.warn(
        "Newsletter: sending disabled — check SUPABASE_SERVICE_ROLE_KEY, NEWSLETTER_FROM, and email provider keys."
      );
    }

    return NextResponse.json({ message: GENERIC_OK }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
