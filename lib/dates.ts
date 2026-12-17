/** A calendar date where the person is, as YYYY-MM-DD. Never a moment in time. */
export type LocalDate = string;

export function localDate(now: Date, timeZone: string): LocalDate {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addDays(day: LocalDate, count: number): LocalDate {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** The last `count` dates ending with `today`, oldest first. */
export function lastDays(today: LocalDate, count: number): LocalDate[] {
  return Array.from({ length: count }, (_, i) => addDays(today, i - count + 1));
}

export function weekday(day: LocalDate): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );
}

export function isWeekend(day: LocalDate): boolean {
  return ["Saturday", "Sunday"].includes(weekday(day));
}
