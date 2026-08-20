import { NextResponse } from "next/server";
import { generateUpcomingSlots } from "@/lib/slot-generation";

// Lets an admin manually trigger slot generation from the dashboard (e.g.
// right after deploying, without waiting for the next cron run).
export async function POST() {
  try {
    const result = await generateUpcomingSlots();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("[api/admin/generate-slots] ", error);
    return NextResponse.json({ error: "Failed to generate slots" }, { status: 500 });
  }
}
