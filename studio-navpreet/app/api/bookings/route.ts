import { NextRequest, NextResponse } from "next/server";
import { getDb, uid, updateDb } from "@/lib/store";
import type { Booking } from "@/lib/types";
import {
  BUDGET_RANGES,
  PLOT_SIZES,
  isServiceType,
  isValidDateStr,
  isValidEmail,
  isValidPhone,
  normalizePhone,
  todayStr,
} from "@/app/book/booking-utils";

export const dynamic = "force-dynamic";

function bad(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

/**
 * Public booking creation.
 * POST /api/bookings → 201 { booking } | 400 { error } | 409 { error: "slot-taken" }
 *
 * The slot is re-checked INSIDE updateDb() so a concurrent request that grabbed
 * the same slot first wins, and the loser gets a clean 409 — no double-bookings.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return bad("We couldn't read that request — please try again.");
  }
  if (typeof body !== "object" || body === null) {
    return bad("We couldn't read that request — please try again.");
  }
  const b = body as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

  const name = str(b.name);
  const phoneRaw = str(b.phone);
  const email = str(b.email).toLowerCase();
  const service = str(b.service);
  const date = str(b.date);
  const slot = str(b.slot);
  const plotSize = str(b.plotSize);
  const budget = str(b.budget);
  const location = str(b.location);
  const notes = str(b.notes);

  // ── Required fields ────────────────────────────────────────────────────────
  if (name.length < 2 || name.length > 100) {
    return bad("Please enter your full name.");
  }
  if (!isValidPhone(phoneRaw)) {
    return bad("Please enter a valid phone number (10–15 digits).");
  }
  if (!isValidEmail(email) || email.length > 120) {
    return bad("Please enter a valid email address.");
  }
  if (!isServiceType(service)) {
    return bad("Please choose one of our services.");
  }
  if (!isValidDateStr(date)) {
    return bad("Please choose a valid date.");
  }
  if (date < todayStr()) {
    return bad("That date has passed — please pick an upcoming day.");
  }

  const { settings } = getDb();
  if (settings.blockedDates.includes(date)) {
    return bad("The studio is closed that day — please pick another date.");
  }
  if (!settings.slotTimes.includes(slot)) {
    return bad("Please choose a valid time slot.");
  }

  // ── Optional fields ────────────────────────────────────────────────────────
  if (plotSize && !PLOT_SIZES.includes(plotSize)) {
    return bad("Please choose a plot size from the list.");
  }
  if (budget && !BUDGET_RANGES.includes(budget)) {
    return bad("Please choose a budget range from the list.");
  }
  if (location.length > 200) {
    return bad("Location is a little long — keep it under 200 characters.");
  }
  if (notes.length > 1000) {
    return bad("Notes are a little long — keep them under 1000 characters.");
  }

  // ── Rate-limit-lite: max a handful of pending requests per phone ──────────
  const phoneDigits = normalizePhone(phoneRaw);
  const pendingCount = getDb().bookings.filter(
    (x) => x.status === "pending" && normalizePhone(x.phone) === phoneDigits
  ).length;
  if (pendingCount > 3) {
    return bad(
      "You already have several pending requests — Navpreet will confirm them within 24 hours. Call the studio if it's urgent."
    );
  }

  // ── Atomic-ish check-and-insert: re-verify the slot inside the mutation ───
  const result = updateDb((db) => {
    const taken = db.bookings.some(
      (x) => x.date === date && x.slot === slot && x.status !== "cancelled"
    );
    if (taken) return { conflict: true as const };

    const booking: Booking = {
      id: uid("bk-"),
      name,
      phone: phoneRaw,
      email,
      service,
      date,
      slot,
      ...(plotSize ? { plotSize } : {}),
      ...(budget ? { budget } : {}),
      ...(location ? { location } : {}),
      ...(notes ? { notes } : {}),
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    db.bookings.push(booking);
    return { conflict: false as const, booking };
  });

  if (result.conflict) {
    return NextResponse.json({ error: "slot-taken" }, { status: 409 });
  }
  return NextResponse.json({ booking: result.booking }, { status: 201 });
}
