import crypto from "crypto";
import { cookies } from "next/headers";

// Simple HMAC-signed cookie session for the /studio admin.
// Set ADMIN_PASSWORD + ADMIN_SECRET in production env.

const PASSWORD = process.env.ADMIN_PASSWORD || "navpreet2026";
const SECRET = process.env.ADMIN_SECRET || "studio-navpreet-dev-secret";
const COOKIE = "snk_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function sign(value: string): string {
  return crypto.createHmac("sha256", SECRET).update(value).digest("hex");
}

export function checkPassword(password: string): boolean {
  return password === PASSWORD;
}

export function makeToken(): string {
  const payload = `admin.${Date.now()}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token: string | undefined): boolean {
  if (!token) return false;
  const idx = token.lastIndexOf(".");
  if (idx < 0) return false;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = sign(payload);
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return verifyToken(store.get(COOKIE)?.value);
}

export const SESSION_COOKIE = COOKIE;
export const SESSION_MAX_AGE = MAX_AGE;
