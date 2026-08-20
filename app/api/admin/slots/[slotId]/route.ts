import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminClient } from "@/lib/supabase";

const schema = z.object({ is_blocked: z.boolean() });

export async function PATCH(
  request: NextRequest,
  { params }: { params: { slotId: string } }
) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "is_blocked must be a boolean" }, { status: 400 });
  }

  const supabase = getAdminClient();

  const { data: slot, error: fetchError } = await supabase
    .from("slots")
    .select("id, is_booked")
    .eq("id", params.slotId)
    .maybeSingle();

  if (fetchError) {
    console.error("[api/admin/slots/:id] fetch", fetchError);
    return NextResponse.json({ error: "Failed to load slot" }, { status: 500 });
  }
  if (!slot) {
    return NextResponse.json({ error: "Slot not found" }, { status: 404 });
  }
  if (slot.is_booked && parsed.data.is_blocked) {
    return NextResponse.json(
      { error: "This slot already has a booking. Cancel the booking first." },
      { status: 409 }
    );
  }

  const { data, error } = await supabase
    .from("slots")
    .update({ is_blocked: parsed.data.is_blocked })
    .eq("id", params.slotId)
    .select()
    .maybeSingle();

  if (error) {
    console.error("[api/admin/slots/:id] update", error);
    return NextResponse.json({ error: "Failed to update slot" }, { status: 500 });
  }

  return NextResponse.json({ slot: data });
}
