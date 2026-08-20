export function getTimeZone(): string {
  return process.env.CAMPUS_TIMEZONE || "UTC";
}

/** "MON" */
export function formatWeekdayShort(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: getTimeZone(),
  })
    .format(new Date(iso))
    .toUpperCase();
}

/** "24" */
export function formatDayNumber(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    timeZone: getTimeZone(),
  }).format(new Date(iso));
}

/** "Mon, Oct 24" */
export function formatDateShort(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: getTimeZone(),
  }).format(new Date(iso));
}

/** "Monday, October 24, 2026" */
export function formatDateLong(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: getTimeZone(),
  }).format(new Date(iso));
}

/** "08:00 AM" */
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: getTimeZone(),
  }).format(new Date(iso));
}

/** Calendar-day key in the campus timezone, e.g. "2026-08-24" — used to
 * group slots by day regardless of the server's own local timezone. */
export function dayKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: getTimeZone(),
  }).format(new Date(iso));
}

/** Hour-of-day (0-23) in the campus timezone — used to bucket slots into
 * Morning/Afternoon/Evening. */
export function hourOfDay(iso: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    hour12: false,
    timeZone: getTimeZone(),
  }).formatToParts(new Date(iso));
  const hour = parts.find((p) => p.type === "hour")?.value ?? "0";
  // "24" is used by some locales for midnight; normalize to 0.
  return parseInt(hour, 10) % 24;
}

/** Today's calendar date in the campus timezone, as {year, month, day}
 * (month is 1-indexed). */
export function todayInTimeZone(timeZone: string): {
  year: number;
  month: number;
  day: number;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return {
    year: parseInt(map.year, 10),
    month: parseInt(map.month, 10),
    day: parseInt(map.day, 10),
  };
}

/** Adds `days` calendar days to a {year, month, day} tuple (handles month/
 * year rollover via the JS Date object, using UTC arithmetic to avoid any
 * local-timezone drift). */
export function addCalendarDays(
  date: { year: number; month: number; day: number },
  days: number
): { year: number; month: number; day: number } {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day + days));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

/**
 * Converts a wall-clock date/time in `timeZone` to the correct UTC instant.
 * Handles DST/offset correctly by round-tripping through Intl. Equivalent to
 * date-fns-tz's `zonedTimeToUtc`, implemented without an extra dependency.
 */
export function zonedTimeToUtc(
  year: number,
  month: number, // 1-indexed
  day: number,
  hour: number,
  minute: number,
  timeZone: string
): Date {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0);

  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = dtf.formatToParts(new Date(utcGuess));
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;

  const asIfUtc = Date.UTC(
    parseInt(map.year, 10),
    parseInt(map.month, 10) - 1,
    parseInt(map.day, 10),
    parseInt(map.hour, 10),
    parseInt(map.minute, 10),
    parseInt(map.second, 10)
  );
  const offsetMs = asIfUtc - utcGuess;
  return new Date(utcGuess - offsetMs);
}
