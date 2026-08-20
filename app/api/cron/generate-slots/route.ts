import { NextRequest, NextResponse } from "next/server";
import { generateUpcomingSlots } from "@/lib/slot-generation";

// Called daily by Vercel Cron (see vercel.json). Vercel automatically sends
// `Authorization: Bearer ${CRON_SECRET}` for cron-triggered requests when a
// CRON_SECRET environment variable is set on the project, so this doubles
// as verifying the request actually came from Vercel Cron and not the
// public internet.
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const expected = process.env.CRON_SECRET;

  if (!expected || authHeader !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await generateUpcomingSlots();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("[api/cron/generate-slots] ", error);
    return NextResponse.json({ error: "Failed to generate slots" }, { status: 500 });
  }
}
