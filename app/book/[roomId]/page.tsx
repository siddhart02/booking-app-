"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ErrorBanner } from "@/components/StatusBanner";
import { getBrowserClient } from "@/lib/supabase/browser";
import {
  dayKey,
  formatDateShort,
  formatDayNumber,
  formatTime,
  formatWeekdayShort,
  hourOfDay,
} from "@/lib/format";
import type { Room, Slot } from "@/lib/types";

type Period = "Morning" | "Afternoon" | "Evening";

function periodOf(iso: string): Period {
  const h = hourOfDay(iso);
  if (h < 12) return "Morning";
  if (h < 17) return "Afternoon";
  return "Evening";
}

const PERIOD_ICONS: Record<Period, string> = {
  Morning: "wb_sunny",
  Afternoon: "partly_cloudy_day",
  Evening: "bedtime",
};

export default function BookRoomPage({ params }: { params: { roomId: string } }) {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);

  const [room, setRoom] = useState<Room | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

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
    setLoading(true);
    fetch(`/api/rooms/${params.roomId}/slots`)
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? "Failed to load slots");
        }
        return res.json();
      })
      .then((data) => {
        setRoom(data.room);
        setSlots(data.slots ?? []);
        if (data.slots?.length) setSelectedDay(dayKey(data.slots[0].start_time));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [params.roomId]);

  const days = useMemo(() => {
    const seen = new Map<string, string>(); // dayKey -> representative iso
    for (const s of slots) {
      const k = dayKey(s.start_time);
      if (!seen.has(k)) seen.set(k, s.start_time);
    }
    return Array.from(seen.entries());
  }, [slots]);

  const slotsForDay = useMemo(
    () => slots.filter((s) => dayKey(s.start_time) === selectedDay),
    [slots, selectedDay]
  );

  const grouped = useMemo(() => {
    const groups: Record<Period, Slot[]> = { Morning: [], Afternoon: [], Evening: [] };
    for (const s of slotsForDay) groups[periodOf(s.start_time)].push(s);
    return groups;
  }, [slotsForDay]);

  const selectedSlot = slots.find((s) => s.id === selectedSlotId) ?? null;

  function handleConfirm() {
    if (!selectedSlotId) return;
    router.push(`/confirm/${selectedSlotId}`);
  }

  return (
    <>
      <SiteHeader user={user} />
      <main className="flex-grow w-full max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-16">
        <div className="mb-12">
          <Link
            href="/details"
            className="flex items-center gap-2 text-primary font-label-md text-label-md mb-6 hover:text-secondary transition-colors w-fit"
          >
            <span className="material-symbols-outlined text-sm" aria-hidden>
              arrow_back
            </span>
            Back to Rooms
          </Link>
          <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary">
            Choose a Time
          </h1>
        </div>

        {error && <ErrorBanner message={error} />}

        {!error && loading && (
          <p className="font-body-md text-body-md text-on-surface-variant">Loading available slots…</p>
        )}

        {!error && !loading && room && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4 flex flex-col gap-8">
              <div className="card flex flex-col gap-4">
                <div className="flex justify-between items-start mb-2">
                  <h2 className="font-headline-md text-headline-md text-primary">{room.name}</h2>
                </div>
                <div className="flex items-center gap-2 text-on-surface-variant font-label-md text-label-md">
                  <span className="material-symbols-outlined text-base" aria-hidden>
                    group
                  </span>
                  Capacity: up to {room.capacity} people
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant">{room.description}</p>
              </div>

              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 lg:sticky lg:top-6">
                <h3 className="font-label-caps text-label-caps text-on-surface-variant mb-4">
                  Booking Summary
                </h3>
                <div className="flex flex-col gap-4 mb-8">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary" aria-hidden>
                      calendar_today
                    </span>
                    <div className="flex flex-col">
                      <span className="font-body-sm text-body-sm text-on-surface-variant">Date</span>
                      <span className="font-body-md text-body-md text-on-surface">
                        {selectedSlot ? formatDateShort(selectedSlot.start_time) : "Select a day"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary" aria-hidden>
                      schedule
                    </span>
                    <div className="flex flex-col">
                      <span className="font-body-sm text-body-sm text-on-surface-variant">Time</span>
                      <span className="font-body-md text-body-md text-on-surface">
                        {selectedSlot ? formatTime(selectedSlot.start_time) : "Select a time slot"}
                      </span>
                    </div>
                  </div>
                </div>
                <button className="btn-primary w-full" disabled={!selectedSlotId} onClick={handleConfirm}>
                  Confirm Booking
                </button>
              </div>
            </div>

            <div className="lg:col-span-8 flex flex-col gap-8">
              {days.length === 0 && (
                <p className="font-body-md text-body-md text-on-surface-variant">
                  No upcoming slots are available for this room right now. Please check back later.
                </p>
              )}

              {days.length > 0 && (
                <>
                  <div className="flex gap-2 overflow-x-auto pb-4 border-b border-outline-variant">
                    {days.map(([key, iso]) => (
                      <button
                        key={key}
                        onClick={() => {
                          setSelectedDay(key);
                          setSelectedSlotId(null);
                        }}
                        className={`flex flex-col items-center min-w-[80px] px-4 py-2 border-b-2 transition-colors cursor-pointer ${
                          selectedDay === key
                            ? "border-primary"
                            : "border-transparent opacity-70 hover:bg-surface-container-lowest"
                        }`}
                      >
                        <span className="font-label-caps text-label-caps text-on-surface-variant mb-1">
                          {formatWeekdayShort(iso)}
                        </span>
                        <span
                          className={`font-headline-md text-headline-md ${
                            selectedDay === key ? "text-primary" : "text-on-surface"
                          }`}
                        >
                          {formatDayNumber(iso)}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col gap-6">
                    {(["Morning", "Afternoon", "Evening"] as Period[]).map((period) =>
                      grouped[period].length === 0 ? null : (
                        <div key={period}>
                          <h4 className="font-label-md text-label-md text-on-surface-variant mb-4 flex items-center gap-2">
                            <span className="material-symbols-outlined text-sm" aria-hidden>
                              {PERIOD_ICONS[period]}
                            </span>{" "}
                            {period}
                          </h4>
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                            {grouped[period].map((slot) => (
                              <button
                                key={slot.id}
                                onClick={() => setSelectedSlotId(slot.id)}
                                className={`rounded-lg py-3 font-label-md text-label-md ${
                                  selectedSlotId === slot.id ? "slot-selected" : "slot-available"
                                }`}
                              >
                                {formatTime(slot.start_time)}
                              </button>
                            ))}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
