import { getDb } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Public read-only settings (contact info, services, etc). */
export async function GET() {
  const { settings } = getDb();
  return NextResponse.json(settings);
}
