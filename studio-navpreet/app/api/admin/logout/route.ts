import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";
import { guard } from "../_lib";

export const dynamic = "force-dynamic";

export async function POST() {
  const denied = await guard();
  if (denied) return denied;

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}