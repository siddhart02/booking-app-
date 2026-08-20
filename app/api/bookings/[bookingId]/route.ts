import { NextRequest, NextResponse } from "next/server";
import { getServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { bookingId: string } }
) {
  const supabase = getServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const { data, error } = await supabase
    .rpc("get_booking_confirmation", { p_booking_id: params.bookingId })
    .maybeSingle();

  if (error) {
    console.error("[api/bookings/:id] ", error);
    return NextResponse.json({ error: "Failed to load booking" }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  return NextResponse.json({ booking: data });
}
