import { NextRequest, NextResponse } from "next/server";
import { availableSlots, getDb } from "@/lib/store";
import { isValidDateStr, todayStr } from "@/app/book/booking-utils";

export const dynamic = "force-dynamic";

/**
 * Public availability lookup.
 * GET /api/slots?date=YYYY-MM-DD → { date, slots: string[], blocked: boolean }
 */
export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date") ?? "";

  if (!isValidDateStr(date)) {
    return NextResponse.json(
      { error: "Please provide a valid date as YYYY-MM-DD." },
      { status: 400 }
    );
  }

  if (date < todayStr()) {
    return NextResponse.json(
      { error: "That date is in the past — please pick an upcoming day." },
      { status: 400 }
    );
  }

  const blocked = getDb().settings.blockedDates.includes(date);

  return NextResponse.json({
    date,
    slots: blocked ? [] : availableSlots(date),
    blocked,
  });
}
