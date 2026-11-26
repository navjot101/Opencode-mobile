// Pure helpers shared by the booking UI (app/book) and the public booking APIs
// (app/api/slots, app/api/bookings). No React and no server-only imports, so
// this module is safe on both sides of the wire.

import { SERVICE_LABELS, type Booking, type ServiceType } from "@/lib/types";

// ─── Option lists (single source of truth for client selects + server checks) ─

export const PLOT_SIZES: string[] = [
  "<1000 sq ft",
  "1000–2500 sq ft",
  "2500–5000 sq ft",
  "5000+ sq ft",
];

export const BUDGET_RANGES: string[] = [
  "₹15–30L",
  "₹30–60L",
  "₹60L–1Cr",
  "₹1Cr+",
  "Not sure",
];

/** Serializable slice of Settings the booking flow needs on the client. */
export interface BookingSettings {
  studioName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  slotTimes: string[];
  blockedDates: string[];
}

// ─── Dates ────────────────────────────────────────────────────────────────────

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const WEEKDAYS_FULL = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Local-time YYYY-MM-DD (month is 1-based). */
export function dateStr(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

export function todayStr(): string {
  const n = new Date();
  return dateStr(n.getFullYear(), n.getMonth() + 1, n.getDate());
}

/** Strict YYYY-MM-DD + real-calendar check (rejects 2026-02-30 etc). */
export function isValidDateStr(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
  );
}

/** Parse a validated YYYY-MM-DD into a local Date (no UTC drift). */
export function parseDateStr(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** "Thursday, 26 November 2026" */
export function formatDateLong(date: string): string {
  const d = parseDateStr(date);
  return `${WEEKDAYS_FULL[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "26 Nov 2026" */
export function formatDateShort(date: string): string {
  const d = parseDateStr(date);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}

/** "14:00" → "2:00 PM" */
export function formatSlot(slot: string): string {
  const [h, m] = slot.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${pad2(m)} ${suffix}`;
}

// ─── Field validation (mirrored client + server) ─────────────────────────────

export function normalizePhone(p: string): string {
  return p.replace(/\D/g, "");
}

/** 10–15 digits; leading + and common separators allowed. */
export function isValidPhone(p: string): boolean {
  const trimmed = p.trim();
  if (!/^\+?[0-9\s\-()]+$/.test(trimmed)) return false;
  const digits = normalizePhone(trimmed);
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidEmail(e: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
}

export function isServiceType(v: string): v is ServiceType {
  return Object.prototype.hasOwnProperty.call(SERVICE_LABELS, v);
}

// ─── Post-booking links ───────────────────────────────────────────────────────

/** Google Calendar "template" link — 1-hour consultation block, IST. */
export function googleCalendarUrl(b: Booking, address: string): string {
  const [y, m, d] = b.date.split("-").map(Number);
  const [hh, mm] = b.slot.split(":").map(Number);
  const day = `${y}${pad2(m)}${pad2(d)}`;
  const start = `${day}T${pad2(hh)}${pad2(mm)}00`;
  const end = `${day}T${pad2(hh + 1)}${pad2(mm)}00`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${SERVICE_LABELS[b.service]} — Studio Navpreet Kaur`,
    dates: `${start}/${end}`,
    details: `Consultation with Navpreet Kaur.\nBooking reference: ${b.id}\nPending confirmation — the studio will personally confirm within 24 hours.`,
    location: address,
    ctz: "Asia/Kolkata",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** wa.me deep link with a pre-filled confirmation message. */
export function whatsappConfirmUrl(b: Booking, whatsapp: string): string {
  const text =
    `Hi Studio Navpreet Kaur! I've requested a ${SERVICE_LABELS[b.service]} consultation ` +
    `on ${formatDateLong(b.date)} at ${formatSlot(b.slot)}.\n` +
    `Booking ref: ${b.id}\nName: ${b.name}`;
  return `https://wa.me/${normalizePhone(whatsapp)}?text=${encodeURIComponent(text)}`;
}
