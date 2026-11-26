import { NextResponse } from "next/server";
import { getDb, updateDb } from "@/lib/store";
import type { BookingStatus } from "@/lib/types";
import { badRequest, guard, isRecord, notFound, readJson, str } from "../_lib";

export const dynamic = "force-dynamic";

const STATUSES: BookingStatus[] = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
];

/** GET /api/admin/bookings — all bookings, newest date first. */
export async function GET() {
  const denied = await guard();
  if (denied) return denied;

  const bookings = [...getDb().bookings].sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      b.slot.localeCompare(a.slot) ||
      b.createdAt.localeCompare(a.createdAt)
  );
  return NextResponse.json(bookings);
}

/** PATCH /api/admin/bookings — { id, status }. */
export async function PATCH(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");

  const id = str(body.id);
  const status = str(body.status) as BookingStatus;
  if (!id) return badRequest("Missing booking id");
  if (!STATUSES.includes(status)) return badRequest("Invalid status");

  const updated = updateDb((db) => {
    const booking = db.bookings.find((b) => b.id === id);
    if (!booking) return null;
    booking.status = status;
    return booking;
  });
  if (!updated) return notFound("Booking not found");
  return NextResponse.json(updated);
}

/** DELETE /api/admin/bookings — { id }. */
export async function DELETE(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body || !isRecord(body)) return badRequest("Invalid JSON body");
  const id = str(body.id);
  if (!id) return badRequest("Missing booking id");

  const removed = updateDb((db) => {
    const before = db.bookings.length;
    db.bookings = db.bookings.filter((b) => b.id !== id);
    return db.bookings.length < before;
  });
  if (!removed) return notFound("Booking not found");
  return NextResponse.json({ ok: true });
}