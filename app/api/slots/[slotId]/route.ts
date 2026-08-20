import { NextRequest, NextResponse } from "next/server";
import { getAnonClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { slotId: string } }
) {
  const supabase = getAnonClient();

  const { data: slot, error: slotError } = await supabase
    .from("slots")
    .select("id, room_id, start_time, end_time, is_booked, is_blocked")
    .eq("id", params.slotId)
    .maybeSingle();

  if (slotError) {
    console.error("[api/slots/:id] ", slotError);
    return NextResponse.json({ error: "Failed to load slot" }, { status: 500 });
  }
  if (!slot) {
    return NextResponse.json({ error: "Slot not found" }, { status: 404 });
  }

  const { data: room, error: roomError } = await supabase
    .from("rooms")
    .select("id, name, capacity, description")
    .eq("id", slot.room_id)
    .maybeSingle();

  if (roomError || !room) {
    console.error("[api/slots/:id] room lookup", roomError);
    return NextResponse.json({ error: "Failed to load room" }, { status: 500 });
  }

  const available =
    !slot.is_booked && !slot.is_blocked && new Date(slot.start_time) > new Date();

  return NextResponse.json({ slot, room, available });
}
