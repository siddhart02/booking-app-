"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ErrorBanner } from "@/components/StatusBanner";
import { getBrowserClient } from "@/lib/supabase/browser";
import { formatDateLong, formatTime } from "@/lib/format";
import type { Room, Slot } from "@/lib/types";

export default function ConfirmSlotPage({ params }: { params: { slotId: string } }) {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);

  const [slot, setSlot] = useState<Slot | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const supabase = getBrowserClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.replace("/login");
        return;
      }
      const name =
        (data.user.user_metadata?.full_name as string | undefined) ||
        (data.user.user_metadata?.name as string | undefined) ||
        data.user.email ||
        "";
      setUser({ name, email: data.user.email ?? "" });
    });
  }, [router]);

  useEffect(() => {
    fetch(`/api/slots/${params.slotId}`)
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? "Failed to load slot");
        }
        return res.json();
      })
      .then((data) => {
        setSlot(data.slot);
        setRoom(data.room);
        setAvailable(data.available);
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [params.slotId]);

  async function handleConfirm() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slot_id: params.slotId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error ?? "Something went wrong. Please try again.");
        setAvailable(false);
        return;
      }
      router.push(`/confirmation/${data.bookingId}`);
    } catch {
      setSubmitError("Network error — please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <SiteHeader user={user} />
      <main className="flex-grow w-full max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-16">
        <div className="max-w-xl mx-auto">
          {room && (
            <Link
              href={`/book/${room.id}`}
              className="flex items-center gap-2 text-primary font-label-md text-label-md mb-6 hover:text-secondary transition-colors w-fit"
            >
              <span className="material-symbols-outlined text-sm" aria-hidden>
                arrow_back
              </span>
              Back to Time Slots
            </Link>
          )}

          <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary mb-8">
            Confirm Your Booking
          </h1>

          {loading && <p className="font-body-md text-body-md text-on-surface-variant">Loading…</p>}

          {loadError && <ErrorBanner message={loadError} />}

          {!loading && !loadError && slot && room && user && (
            <div className="flex flex-col gap-6">
              {!available && (
                <ErrorBanner
                  message={
                    submitError ?? "This slot was just booked by someone else — please pick another."
                  }
                />
              )}

              <div className="card flex flex-col gap-5">
                <SummaryRow icon="meeting_room" label="Room" value={room.name} />
                <SummaryRow icon="calendar_today" label="Date" value={formatDateLong(slot.start_time)} />
                <SummaryRow
                  icon="schedule"
                  label="Time"
                  value={`${formatTime(slot.start_time)} - ${formatTime(slot.end_time)}`}
                />
                <SummaryRow icon="person" label="Name" value={user.name} />
                <SummaryRow icon="mail" label="Email" value={user.email} />
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link href={`/book/${room.id}`} className="btn-secondary flex-1 text-center">
                  Choose a different slot
                </Link>
                <button
                  className="btn-primary flex-1"
                  disabled={!available || submitting}
                  onClick={handleConfirm}
                >
                  {submitting ? "Confirming…" : "Confirm Booking"}
                </button>
              </div>
            </div>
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
        <span className="font-body-md text-body-md text-on-surface break-all">{value}</span>
      </div>
    </div>
  );
}
