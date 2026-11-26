// Shared guards + validators for admin API routes.
// Not a route itself — only route.ts files become endpoints.

import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import type { PageBlock } from "@/lib/types";

/** Returns a 401 response when the caller is not an authed admin, else null. */
export async function guard(): Promise<NextResponse | null> {
  if (await isAdmin()) return null;
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export function badRequest(error: string): NextResponse {
  return NextResponse.json({ error }, { status: 400 });
}

export function notFound(error = "Not found"): NextResponse {
  return NextResponse.json({ error }, { status: 404 });
}

export function conflict(error: string): NextResponse {
  return NextResponse.json({ error }, { status: 409 });
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Coerce to string (never trust client shapes). */
export function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

/** Keep only string entries of an array. */
export function strArray(v: unknown): string[] {
  return Array.isArray(v)
    ? v.filter((x): x is string => typeof x === "string")
    : [];
}

/** Parse a JSON object body, or null when malformed. */
export async function readJson(
  req: Request
): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    return isRecord(body) ? body : null;
  } catch {
    return null;
  }
}

/** Trimmed non-empty string, else null. */
export function requiredString(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length > 0 ? t : null;
}

// ─── Page blocks: loose validation — every block must carry a known type ─────

export function sanitizeBlocks(v: unknown): PageBlock[] | null {
  if (!Array.isArray(v)) return null;
  const out: PageBlock[] = [];
  for (const raw of v) {
    if (!isRecord(raw)) return null;
    switch (raw.type) {
      case "hero":
        out.push({
          type: "hero",
          title: str(raw.title),
          subtitle: str(raw.subtitle) || undefined,
          image: str(raw.image) || undefined,
        });
        break;
      case "text":
        out.push({
          type: "text",
          heading: str(raw.heading) || undefined,
          body: str(raw.body),
        });
        break;
      case "image":
        out.push({
          type: "image",
          src: str(raw.src),
          caption: str(raw.caption) || undefined,
        });
        break;
      case "gallery":
        out.push({ type: "gallery", images: strArray(raw.images) });
        break;
      case "model":
        out.push({
          type: "model",
          url: str(raw.url),
          caption: str(raw.caption) || undefined,
        });
        break;
      case "quote":
        out.push({
          type: "quote",
          text: str(raw.text),
          author: str(raw.author) || undefined,
        });
        break;
      case "cta":
        out.push({ type: "cta", label: str(raw.label), href: str(raw.href) });
        break;
      default:
        return null; // unknown block type
    }
  }
  return out;
}