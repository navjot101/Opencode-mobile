import { NextResponse } from "next/server";
import { getDb, updateDb } from "@/lib/store";
import type { Settings, Testimonial } from "@/lib/types";
import { badRequest, guard, isRecord, readJson, str, strArray } from "../_lib";

export const dynamic = "force-dynamic";

/** GET /api/admin/settings — full settings object. */
export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  return NextResponse.json(getDb().settings);
}

// ─── Whitelisted top-level keys + shape coercion ─────────────────────────────

const STRING_KEYS = [
  "studioName",
  "tagline",
  "phone",
  "whatsapp",
  "email",
  "address",
  "instagram",
] as const;

const STRING_ARRAY_KEYS = ["bio", "slotTimes", "blockedDates"] as const;

function sanitizeStats(
  v: unknown
): Settings["stats"] | null {
  if (!Array.isArray(v)) return null;
  const out: Settings["stats"] = [];
  for (const raw of v) {
    if (!isRecord(raw)) continue;
    const value =
      typeof raw.value === "number"
        ? raw.value
        : Number.parseFloat(str(raw.value));
    out.push({
      label: str(raw.label),
      value: Number.isFinite(value) ? value : 0,
      suffix: str(raw.suffix),
    });
  }
  return out;
}

function sanitizeServices(v: unknown): Settings["services"] | null {
  if (!Array.isArray(v)) return null;
  const out: Settings["services"] = [];
  for (const raw of v) {
    if (!isRecord(raw)) continue;
    out.push({
      title: str(raw.title),
      description: str(raw.description),
      icon: str(raw.icon),
    });
  }
  return out;
}

function sanitizeTestimonials(v: unknown): Testimonial[] | null {
  if (!Array.isArray(v)) return null;
  const out: Testimonial[] = [];
  for (const raw of v) {
    if (!isRecord(raw)) continue;
    out.push({
      quote: str(raw.quote),
      name: str(raw.name),
      detail: str(raw.detail),
    });
  }
  return out;
}

/** PATCH /api/admin/settings — partial merge, whitelisted keys only. */
export async function PATCH(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");

  const settings = updateDb((db) => {
    const s = db.settings;

    for (const key of STRING_KEYS) {
      if (typeof body[key] === "string") s[key] = body[key] as string;
    }
    for (const key of STRING_ARRAY_KEYS) {
      if (Array.isArray(body[key])) s[key] = strArray(body[key]);
    }

    if (body.heroModelUrl !== undefined) {
      s.heroModelUrl =
        typeof body.heroModelUrl === "string" && body.heroModelUrl.trim()
          ? body.heroModelUrl.trim()
          : undefined;
    }
    if (body.stats !== undefined) {
      const stats = sanitizeStats(body.stats);
      if (stats) s.stats = stats;
    }
    if (body.services !== undefined) {
      const services = sanitizeServices(body.services);
      if (services) s.services = services;
    }
    if (body.testimonials !== undefined) {
      const testimonials = sanitizeTestimonials(body.testimonials);
      if (testimonials) s.testimonials = testimonials;
    }

    return s;
  });

  return NextResponse.json(settings);
}