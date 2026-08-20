import { NextResponse } from "next/server";
import { getAnonClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = getAnonClient();
  const { data, error } = await supabase
    .from("rooms")
    .select("id, name, capacity, description, open_time, close_time, slot_duration_minutes")
    .order("name", { ascending: true });

  if (error) {
    console.error("[api/rooms] ", error);
    return NextResponse.json({ error: "Failed to load rooms" }, { status: 500 });
  }

  return NextResponse.json({ rooms: data });
}
