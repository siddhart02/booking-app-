"use client";

import { useEffect, useState } from "react";
import { ErrorBanner } from "@/components/StatusBanner";
import { formatDateShort, formatTime } from "@/lib/format";
import type { Room } from "@/lib/types";

interface AdminBooking {
  id: string;
  student_name: string;
  student_email: string;
  created_at: string;
  status: string;
  room_id: string;
  room_name: string;
  start_time: string;
  end_time: string;
}

export function BookingsPanel() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomFilter, setRoomFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/rooms")
      .then((res) => res.json())
      .then((data) => setRooms(data.rooms ?? []))
      .catch(() => {});
  }, []);

  function load() {
    setLoading(true);
    setError(null);
    const qs = new URLSearchParams();
    if (roomFilter) qs.set("room_id", roomFilter);
    if (dateFilter) qs.set("date", dateFilter);
    fetch(`/api/admin/bookings?${qs.toString()}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load bookings");
        return res.json();
      })
      .then((data) => setBookings(data.bookings ?? []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, [roomFilter, dateFilter]);

  async function handleCancel(booking: AdminBooking) {
    const confirmed = window.confirm(
      `Cancel ${booking.student_name}'s booking for ${booking.room_name} on ${formatDateShort(booking.start_time)}? This frees up the slot.`
    );
    if (!confirmed) return;

    setCancellingId(booking.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${booking.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to cancel booking");
      setBookings((prev) => prev.filter((b) => b.id !== booking.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel booking");
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-4">
        <div>
          <label className="label-field">Room</label>
          <select
            className="input-field"
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
          >
            <option value="">All rooms</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label-field">Date</label>
          <input
            type="date"
            className="input-field"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>
      </div>

      {error && <ErrorBanner message={error} />}
      {loading && <p className="font-body-md text-body-md text-on-surface-variant">Loading bookings…</p>}

      {!loading && bookings.length === 0 && (
        <p className="font-body-md text-body-md text-on-surface-variant">No bookings match these filters.</p>
      )}

      {!loading && bookings.length > 0 && (
        <div className="overflow-x-auto card p-0">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant">
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Room</Th>
                <Th>Date</Th>
                <Th>Time</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className="border-b border-outline-variant last:border-0">
                  <Td>{b.student_name}</Td>
                  <Td>{b.student_email}</Td>
                  <Td>{b.room_name}</Td>
                  <Td>{formatDateShort(b.start_time)}</Td>
                  <Td>{formatTime(b.start_time)}</Td>
                  <Td>
                    <button
                      onClick={() => handleCancel(b)}
                      disabled={cancellingId === b.id}
                      className="font-label-sm text-label-sm text-error-rose underline"
                    >
                      {cancellingId === b.id ? "Cancelling…" : "Cancel"}
                    </button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Th({ children }: { children?: React.ReactNode }) {
  return (
    <th className="font-label-sm text-label-sm uppercase text-on-surface-variant px-4 py-3">
      {children}
    </th>
  );
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="font-body-md text-body-md text-on-surface px-4 py-3">{children}</td>;
}
