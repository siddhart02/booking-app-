import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase";

export async function DELETE(
  request: NextRequest,
  { params }: { params: { bookingId: string } }
) {
  const supabase = getAdminClient();
  const { error } = await supabase.rpc("admin_cancel_booking", {
    p_booking_id: params.bookingId,
  });

  if (error) {
    if (error.message.includes("BOOKING_NOT_FOUND")) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    console.error("[api/admin/bookings/:id] ", error);
    return NextResponse.json({ error: "Failed to cancel booking" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
