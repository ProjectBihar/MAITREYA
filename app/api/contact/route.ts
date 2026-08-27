import { NextResponse } from "next/server";
import { parseAdminEmails } from "../../../lib/admin-auth";
import { isNewsletterSendingEnabled } from "../../../lib/newsletter/config";
import { sendEmail } from "../../../lib/newsletter/send-email";
import {
  clientIpFromRequest,
  isContactRateLimited,
} from "../../../lib/newsletter/rate-limit";

const GENERIC_OK =
  "Thank you. If the note can be delivered, the editors will see it shortly.";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const ip = clientIpFromRequest(request);
    if (isContactRateLimited(ip)) {
      return NextResponse.json({ message: GENERIC_OK }, { status: 200 });
    }

    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const website = typeof body.website === "string" ? body.website.trim() : "";

    if (website) {
      return NextResponse.json({ message: GENERIC_OK }, { status: 200 });
    }

    if (!name || name.length > 120) {
      return NextResponse.json(
        { error: "Please include your name." },
        { status: 400 }
      );
    }

    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!message || message.length > 4000) {
      return NextResponse.json(
        { error: "Please include a short message." },
        { status: 400 }
      );
    }

    const inbox = parseAdminEmails()[0];
    if (!inbox || !isNewsletterSendingEnabled()) {
      return NextResponse.json(
        { error: "Correspondence is not configured yet." },
        { status: 503 }
      );
    }

    const escapeHtml = (value: string) =>
      value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\n/g, "<br />");

    const sent = await sendEmail({
      to: inbox,
      replyTo: email,
      subject: `MAITREYA contact: ${name}`,
      text: `From: ${name} <${email}>\n\n${message}`,
      html: `<p>From: ${safeName} &lt;${safeEmail}&gt;</p><p>${safeMessage}</p>`,
    });

    if (!sent) {
      return NextResponse.json(
        { error: "The note could not be sent. Please try again shortly." },
        { status: 502 }
      );
    }

    return NextResponse.json({ message: GENERIC_OK }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
