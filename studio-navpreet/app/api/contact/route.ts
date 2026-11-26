import { NextRequest, NextResponse } from "next/server";
import { uid, updateDb } from "@/lib/store";
import type { ContactMessage } from "@/lib/types";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Public contact endpoint — validated, honeypot-guarded. */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const name = str(body.name);
  const email = str(body.email);
  const phone = str(body.phone);
  const message = str(body.message);
  const website = str(body.website); // honeypot

  // Bots fill the hidden field — accept silently, store nothing.
  if (website) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  if (name.length < 2) {
    return NextResponse.json(
      { error: "Please provide your name." },
      { status: 400 }
    );
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: "Please provide a valid email address." },
      { status: 400 }
    );
  }
  if (message.length < 10) {
    return NextResponse.json(
      { error: "Please tell us a little more about your project." },
      { status: 400 }
    );
  }
  if (message.length > 5000 || name.length > 120 || email.length > 254) {
    return NextResponse.json({ error: "Message too long." }, { status: 400 });
  }

  const msg: ContactMessage = {
    id: uid("msg-"),
    name,
    email,
    ...(phone ? { phone } : {}),
    message,
    createdAt: new Date().toISOString(),
    read: false,
  };

  updateDb((db) => {
    db.messages.push(msg);
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
