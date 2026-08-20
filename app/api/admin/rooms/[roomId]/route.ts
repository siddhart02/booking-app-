import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminClient } from "@/lib/supabase";

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;

const updateSchema = z.object({
  capacity: z.number().int().positive().optional(),
  description: z.string().max(2000).optional(),
  open_time: z.string().regex(timeRegex, "Use HH:MM format").optional(),
  close_time: z.string().regex(timeRegex, "Use HH:MM format").optional(),
  slot_duration_minutes: z.number().int().positive().max(480).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  if (
    parsed.data.open_time &&
    parsed.data.close_time &&
    parsed.data.open_time >= parsed.data.close_time
  ) {
    return NextResponse.json(
      { error: "Open time must be before close time" },
      { status: 400 }
    );
  }

  const supabase = getAdminClient();
  const { data, error } = await supabase
    .from("rooms")
    .update(parsed.data)
    .eq("id", params.roomId)
    .select()
    .maybeSingle();

  if (error) {
    console.error("[api/admin/rooms/:id] ", error);
    return NextResponse.json({ error: "Failed to update room" }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  return NextResponse.json({ room: data });
}
