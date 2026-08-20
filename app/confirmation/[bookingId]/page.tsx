"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ErrorBanner } from "@/components/StatusBanner";
import { getBrowserClient } from "@/lib/supabase/browser";
import { formatDateLong, formatTime } from "@/lib/format";

interface BookingConfirmation {
  booking_id: string;
  room_name: string;
  start_time: string;
  end_time: string;
  student_name: string;
  student_email: string;
  status: string;
}

export default function ConfirmationPage({ params }: { params: { bookingId: string } }) {
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [booking, setBooking] = useState<BookingConfirmation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getBrowserClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      const name =
        (data.user.user_metadata?.full_name as string | undefined) ||
        (data.user.user_metadata?.name as string | undefined) ||
        data.user.email ||
        "";
      setUser({ name, email: data.user.email ?? "" });
    });
  }, []);

  useEffect(() => {
    fetch(`/api/bookings/${params.bookingId}`)
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? "Failed to load booking");
        }
        return res.json();
      })
      .then((data) => setBooking(data.booking))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [params.bookingId]);

  return (
    <>
      <SiteHeader user={user} />
      <main className="flex-grow w-full max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-16">
        <div className="max-w-xl mx-auto flex flex-col items-center text-center gap-6">
          {loading && <p className="font-body-md text-body-md text-on-surface-variant">Loading…</p>}

          {error && <ErrorBanner message={error} />}

          {!loading && !error && booking && (
            <>
              <div className="w-16 h-16 rounded-full bg-success-green/10 flex items-center justify-center">
                <span className="material-symbols-outlined text-success-green text-4xl" aria-hidden>
                  check_circle
                </span>
              </div>
              <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary">
                Booking Confirmed
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                A confirmation email has been sent to {booking.student_email}.
              </p>

              <div className="card w-full text-left flex flex-col gap-5">
                <SummaryRow icon="meeting_room" label="Room" value={booking.room_name} />
                <SummaryRow icon="calendar_today" label="Date" value={formatDateLong(booking.start_time)} />
                <SummaryRow
                  icon="schedule"
                  label="Time"
                  value={`${formatTime(booking.start_time)} - ${formatTime(booking.end_time)}`}
                />
                <SummaryRow icon="person" label="Name" value={booking.student_name} />
              </div>

              <Link href="/details" className="btn-secondary">
                Back to Rooms
              </Link>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function SummaryRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="material-symbols-outlined text-primary" aria-hidden>
        {icon}
      </span>
      <div className="flex flex-col">
        <span className="font-body-sm text-body-sm text-on-surface-variant">{label}</span>
        <span className="font-body-md text-body-md text-on-surface">{value}</span>
      </div>
    </div>
  );
}
