import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerClient } from "@/lib/supabase/server";
import { sendBookingConfirmationEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

const bookingSchema = z.object({
  slot_id: z.string().uuid(),
});

const ERROR_MESSAGES: Record<string, { status: number; message: string }> = {
  NOT_AUTHENTICATED: {
    status: 401,
    message: "Please sign in to book a room.",
  },
  ALREADY_BOOKED: {
    status: 409,
    message: "You already have an upcoming booking. Only one active booking is allowed at a time.",
  },
  SLOT_TAKEN: {
    status: 409,
    message: "This slot was just booked by someone else — please pick another.",
  },
  SLOT_PAST: {
    status: 409,
    message: "This slot is no longer available. Please pick another.",
  },
  SLOT_NOT_FOUND: {
    status: 404,
    message: "That slot no longer exists. Please pick another.",
  },
};

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const { slot_id } = parsed.data;

  // Use the session-scoped client (not the static anon client) so the RPC
  // runs as the logged-in student — auth.uid() inside create_booking
  // resolves to them, and their name/email are pulled server-side from
  // auth.users rather than trusted from the request body.
  const supabase = getServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to book a room." }, { status: 401 });
  }

  const { data, error } = await supabase.rpc("create_booking", { p_slot_id: slot_id });

  if (error) {
    const known = Object.keys(ERROR_MESSAGES).find((code) => error.message.includes(code));
    if (known) {
      const { status, message } = ERROR_MESSAGES[known];
      return NextResponse.json({ error: message, code: known }, { status });
    }
    console.error("[api/bookings] create_booking RPC failed", error);
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
  }

  const booking = Array.isArray(data) ? data[0] : data;
  if (!booking) {
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
  }

  // Best-effort: a failed email should not fail the booking, which has
  // already been committed in the database.
  const emailResult = await sendBookingConfirmationEmail({
    to: booking.student_email,
    studentName: booking.student_name,
    roomName: booking.room_name,
    startTimeIso: booking.start_time,
    endTimeIso: booking.end_time,
    bookingId: booking.booking_id,
  });

  return NextResponse.json({
    bookingId: booking.booking_id,
    emailSent: emailResult.sent,
  });
}
