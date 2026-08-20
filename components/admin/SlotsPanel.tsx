"use client";

import { useEffect, useMemo, useState } from "react";
import { ErrorBanner } from "@/components/StatusBanner";
import { dayKey, formatDateShort, formatTime } from "@/lib/format";
import type { Room, Slot } from "@/lib/types";

export function SlotsPanel() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomId, setRoomId] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/rooms")
      .then((res) => res.json())
      .then((data) => {
        setRooms(data.rooms ?? []);
        if (data.rooms?.[0]) setRoomId(data.rooms[0].id);
      })
      .catch(() => setError("Failed to load rooms"));
  }, []);

  function loadSlots(forRoomId: string) {
    if (!forRoomId) return;
    setLoading(true);
    fetch(`/api/admin/slots?room_id=${forRoomId}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load slots");
        return res.json();
      })
      .then((data) => setSlots(data.slots ?? []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (roomId) loadSlots(roomId);
  }, [roomId]);

  const grouped = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of slots) {
      const key = dayKey(s.start_time);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return Array.from(map.entries());
  }, [slots]);

  async function toggleBlock(slot: Slot) {
    setTogglingId(slot.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/slots/${slot.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_blocked: !slot.is_blocked }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update slot");
      setSlots((prev) => prev.map((s) => (s.id === slot.id ? data.slot : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update slot");
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <label className="label-field">Room</label>
        <select className="input-field max-w-xs" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorBanner message={error} />}
      {loading && <p className="font-body-md text-body-md text-on-surface-variant">Loading slots…</p>}

      {!loading && grouped.length === 0 && (
        <p className="font-body-md text-body-md text-on-surface-variant">
          No upcoming slots found for this room. Try "Generate Slots Now" on the Rooms tab.
        </p>
      )}

      <div className="flex flex-col gap-6">
        {grouped.map(([key, daySlots]) => (
          <div key={key}>
            <h4 className="font-label-md text-label-md text-on-surface-variant mb-3">
              {formatDateShort(daySlots[0].start_time)}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {daySlots.map((slot) => {
                const status = slot.is_booked ? "Booked" : slot.is_blocked ? "Blocked" : "Available";
                const statusClass = slot.is_booked
                  ? "bg-surface-container-high border-outline-variant text-outline"
                  : slot.is_blocked
                    ? "bg-error-container border-error text-on-error-container"
                    : "bg-surface border-secondary text-secondary";
                return (
                  <div
                    key={slot.id}
                    className={`rounded-lg border p-3 flex flex-col gap-2 items-center ${statusClass}`}
                  >
                    <span className="font-label-md text-label-md">{formatTime(slot.start_time)}</span>
                    <span className="font-label-sm text-label-sm uppercase">{status}</span>
                    {!slot.is_booked && (
                      <button
                        onClick={() => toggleBlock(slot)}
                        disabled={togglingId === slot.id}
                        className="font-label-sm text-label-sm underline text-on-surface-variant hover:text-secondary"
                      >
                        {togglingId === slot.id
                          ? "Updating…"
                          : slot.is_blocked
                            ? "Unblock"
                            : "Block"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
