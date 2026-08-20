import { getAdminClient } from "./supabase";
import { addCalendarDays, getTimeZone, todayInTimeZone, zonedTimeToUtc } from "./format";
import type { Room } from "./types";

const ROLLING_WINDOW_DAYS = 7;

function parseTimeOfDay(t: string): { hour: number; minute: number } {
  const [hourStr, minuteStr] = t.split(":");
  return { hour: parseInt(hourStr, 10), minute: parseInt(minuteStr, 10) };
}

interface GenerationResult {
  roomsProcessed: number;
  slotsInserted: number;
}

/**
 * Generates slots for every room for a rolling window of the next
 * ROLLING_WINDOW_DAYS days (today included), based on each room's
 * open_time/close_time/slot_duration_minutes. Safe to run repeatedly —
 * existing slots (same room_id + start_time) are left untouched thanks to
 * the unique constraint + ignoreDuplicates upsert.
 */
export async function generateUpcomingSlots(): Promise<GenerationResult> {
  const admin = getAdminClient();
  const timeZone = getTimeZone();

  const { data: rooms, error: roomsError } = await admin
    .from("rooms")
    .select("*");
  if (roomsError) throw roomsError;

  const start = todayInTimeZone(timeZone);
  const rows: {
    room_id: string;
    start_time: string;
    end_time: string;
  }[] = [];

  for (const room of (rooms ?? []) as Room[]) {
    const open = parseTimeOfDay(room.open_time);
    const close = parseTimeOfDay(room.close_time);
    const openMinutes = open.hour * 60 + open.minute;
    const closeMinutes = close.hour * 60 + close.minute;
    const duration = room.slot_duration_minutes;

    if (duration <= 0 || openMinutes >= closeMinutes) continue;

    for (let dayOffset = 0; dayOffset < ROLLING_WINDOW_DAYS; dayOffset++) {
      const date = addCalendarDays(start, dayOffset);

      for (
        let mins = openMinutes;
        mins + duration <= closeMinutes;
        mins += duration
      ) {
        const startHour = Math.floor(mins / 60);
        const startMinute = mins % 60;
        const endMins = mins + duration;
        const endHour = Math.floor(endMins / 60);
        const endMinute = endMins % 60;

        const startDate = zonedTimeToUtc(
          date.year,
          date.month,
          date.day,
          startHour,
          startMinute,
          timeZone
        );
        const endDate = zonedTimeToUtc(
          date.year,
          date.month,
          date.day,
          endHour,
          endMinute,
          timeZone
        );

        rows.push({
          room_id: room.id,
          start_time: startDate.toISOString(),
          end_time: endDate.toISOString(),
        });
      }
    }
  }

  if (rows.length === 0) {
    return { roomsProcessed: rooms?.length ?? 0, slotsInserted: 0 };
  }

  // Chunk inserts to stay well under request size limits.
  const CHUNK_SIZE = 500;
  let inserted = 0;
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const chunk = rows.slice(i, i + CHUNK_SIZE);
    const { data, error } = await admin
      .from("slots")
      .upsert(chunk, { onConflict: "room_id,start_time", ignoreDuplicates: true })
      .select("id");
    if (error) throw error;
    inserted += data?.length ?? 0;
  }

  return { roomsProcessed: rooms?.length ?? 0, slotsInserted: inserted };
}
