"use client";

import { useEffect, useState } from "react";
import { ErrorBanner, SuccessBanner } from "@/components/StatusBanner";
import type { Room } from "@/lib/types";

type EditableRoom = {
  capacity: string;
  description: string;
  open_time: string;
  close_time: string;
  slot_duration_minutes: string;
};

function toEditable(room: Room): EditableRoom {
  return {
    capacity: String(room.capacity),
    description: room.description,
    open_time: room.open_time.slice(0, 5),
    close_time: room.close_time.slice(0, 5),
    slot_duration_minutes: String(room.slot_duration_minutes),
  };
}

export function RoomsPanel() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [edits, setEdits] = useState<Record<string, EditableRoom>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [generateStatus, setGenerateStatus] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  function load() {
    setLoading(true);
    fetch("/api/admin/rooms")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load rooms");
        return res.json();
      })
      .then((data) => {
        setRooms(data.rooms ?? []);
        const nextEdits: Record<string, EditableRoom> = {};
        for (const room of data.rooms ?? []) nextEdits[room.id] = toEditable(room);
        setEdits(nextEdits);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  function updateField(roomId: string, field: keyof EditableRoom, value: string) {
    setEdits((prev) => ({ ...prev, [roomId]: { ...prev[roomId], [field]: value } }));
  }

  async function handleSave(roomId: string) {
    const edit = edits[roomId];
    setSavingId(roomId);
    setSavedId(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/rooms/${roomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          capacity: parseInt(edit.capacity, 10),
          description: edit.description,
          open_time: edit.open_time,
          close_time: edit.close_time,
          slot_duration_minutes: parseInt(edit.slot_duration_minutes, 10),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save room");
      setRooms((prev) => prev.map((r) => (r.id === roomId ? data.room : r)));
      setSavedId(roomId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save room");
    } finally {
      setSavingId(null);
    }
  }

  async function handleGenerateSlots() {
    setGenerating(true);
    setGenerateStatus(null);
    try {
      const res = await fetch("/api/admin/generate-slots", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to generate slots");
      setGenerateStatus(
        `Done — checked ${data.roomsProcessed} room(s), created ${data.slotsInserted} new slot(s).`
      );
    } catch (err) {
      setGenerateStatus(err instanceof Error ? err.message : "Failed to generate slots");
    } finally {
      setGenerating(false);
    }
  }

  if (loading) return <p className="font-body-md text-body-md text-on-surface-variant">Loading rooms…</p>;
  if (error) return <ErrorBanner message={error} />;

  return (
    <div className="flex flex-col gap-8">
      <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-headline-md text-headline-md text-on-surface mb-1">Slot generation</h3>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Slots are generated automatically every day for the next 7 days. Use this to generate
            them immediately (e.g. right after changing a room's hours).
          </p>
        </div>
        <button className="btn-primary shrink-0" onClick={handleGenerateSlots} disabled={generating}>
          {generating ? "Generating…" : "Generate Slots Now"}
        </button>
      </div>
      {generateStatus && <SuccessBanner message={generateStatus} />}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {rooms.map((room) => {
          const edit = edits[room.id];
          if (!edit) return null;
          return (
            <div key={room.id} className="card flex flex-col gap-4">
              <h3 className="font-headline-md text-headline-md text-on-surface">{room.name}</h3>

              <div>
                <label className="label-field">Capacity</label>
                <input
                  type="number"
                  min={1}
                  className="input-field"
                  value={edit.capacity}
                  onChange={(e) => updateField(room.id, "capacity", e.target.value)}
                />
              </div>

              <div>
                <label className="label-field">Description</label>
                <textarea
                  className="input-field min-h-[96px]"
                  value={edit.description}
                  onChange={(e) => updateField(room.id, "description", e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-field">Open time</label>
                  <input
                    type="time"
                    className="input-field"
                    value={edit.open_time}
                    onChange={(e) => updateField(room.id, "open_time", e.target.value)}
                  />
                </div>
                <div>
                  <label className="label-field">Close time</label>
                  <input
                    type="time"
                    className="input-field"
                    value={edit.close_time}
                    onChange={(e) => updateField(room.id, "close_time", e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="label-field">Slot duration (minutes)</label>
                <input
                  type="number"
                  min={5}
                  step={5}
                  className="input-field"
                  value={edit.slot_duration_minutes}
                  onChange={(e) => updateField(room.id, "slot_duration_minutes", e.target.value)}
                />
              </div>

              <button
                className="btn-primary"
                onClick={() => handleSave(room.id)}
                disabled={savingId === room.id}
              >
                {savingId === room.id ? "Saving…" : "Save changes"}
              </button>
              {savedId === room.id && (
                <p className="font-label-sm text-label-sm text-success-emerald">Saved.</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
