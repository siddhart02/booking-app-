import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase";
import { getTimeZone, zonedTimeToUtc } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const roomId = request.nextUrl.searchParams.get("room_id");
  const date = request.nextUrl.searchParams.get("date"); // YYYY-MM-DD, campus tz

  const supabase = getAdminClient();
  let query = supabase
    .from("bookings")
    .select(
      "id, student_name, student_email, created_at, status, room_id, rooms(name), slots!inner(start_time, end_time)"
    )
    .eq("status", "confirmed")
    .order("created_at", { ascending: false });

  if (roomId) {
    query = query.eq("room_id", roomId);
  }

  if (date) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!match) {
      return NextResponse.json({ error: "date must be YYYY-MM-DD" }, { status: 400 });
    }
    const [, y, m, d] = match;
    const timeZone = getTimeZone();
    const dayStart = zonedTimeToUtc(parseInt(y, 10), parseInt(m, 10), parseInt(d, 10), 0, 0, timeZone);
    const dayEnd = zonedTimeToUtc(parseInt(y, 10), parseInt(m, 10), parseInt(d, 10) + 1, 0, 0, timeZone);
    query = query.gte("slots.start_time", dayStart.toISOString()).lt("slots.start_time", dayEnd.toISOString());
  }

  const { data, error } = await query;

  if (error) {
    console.error("[api/admin/bookings] ", error);
    return NextResponse.json({ error: "Failed to load bookings" }, { status: 500 });
  }

  const bookings = (data ?? []).map((b: any) => ({
    id: b.id,
    student_name: b.student_name,
    student_email: b.student_email,
    created_at: b.created_at,
    status: b.status,
    room_id: b.room_id,
    room_name: b.rooms?.name ?? "Unknown",
    start_time: b.slots?.start_time,
    end_time: b.slots?.end_time,
  }));

  return NextResponse.json({ bookings });
}
