import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const roomId = request.nextUrl.searchParams.get("room_id");
  if (!roomId) {
    return NextResponse.json({ error: "room_id is required" }, { status: 400 });
  }

  const now = new Date();
  const twoWeeksOut = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  const supabase = getAdminClient();
  const { data, error } = await supabase
    .from("slots")
    .select("id, room_id, start_time, end_time, is_booked, is_blocked")
    .eq("room_id", roomId)
    .gte("start_time", now.toISOString())
    .lte("start_time", twoWeeksOut.toISOString())
    .order("start_time", { ascending: true });

  if (error) {
    console.error("[api/admin/slots] ", error);
    return NextResponse.json({ error: "Failed to load slots" }, { status: 500 });
  }

  return NextResponse.json({ slots: data });
}
