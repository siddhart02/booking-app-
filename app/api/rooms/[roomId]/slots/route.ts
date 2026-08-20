import { NextRequest, NextResponse } from "next/server";
import { getAnonClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  const supabase = getAnonClient();

  const { data: room, error: roomError } = await supabase
    .from("rooms")
    .select("id, name, capacity, description, open_time, close_time, slot_duration_minutes")
    .eq("id", params.roomId)
    .maybeSingle();

  if (roomError) {
    console.error("[api/rooms/:id/slots] room lookup", roomError);
    return NextResponse.json({ error: "Failed to load room" }, { status: 500 });
  }
  if (!room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  // Only future, unbooked, unblocked slots — this is a public availability
  // view, so booked slots are simply omitted rather than shown as "taken".
  const { data: slots, error: slotsError } = await supabase
    .from("slots")
    .select("id, start_time, end_time")
    .eq("room_id", params.roomId)
    .eq("is_booked", false)
    .eq("is_blocked", false)
    .gt("start_time", new Date().toISOString())
    .order("start_time", { ascending: true });

  if (slotsError) {
    console.error("[api/rooms/:id/slots] slots lookup", slotsError);
    return NextResponse.json({ error: "Failed to load slots" }, { status: 500 });
  }

  return NextResponse.json({ room, slots });
}
