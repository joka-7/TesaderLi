/** Calendar arithmetic on `YYYY-MM-DD` strings, and the Hebrew way to show them. */

export const TIME_ZONE = "Asia/Jerusalem";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"] as const;

function toUtc(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

/** Whether `value` is a date that exists: `2027-02-30` is not. */
export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const parsed = toUtc(value);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

export function addDays(date: string, days: number): string {
  return new Date(toUtc(date).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / DAY_MS);
}

/** "יום רביעי", or "שבת" on its own. */
export function weekdayName(date: string): string {
  const name = WEEKDAYS[toUtc(date).getUTCDay()] ?? "";
  return name === "שבת" ? name : `יום ${name}`;
}

/** "30.12" */
export function shortDate(date: string): string {
  const [, , month, day] = ISO_DATE.exec(date) ?? [];
  return `${Number(day)}.${Number(month)}`;
}

/** "יום רביעי 30.12" */
export function dayLabel(date: string): string {
  return `${weekdayName(date)} ${shortDate(date)}`;
}

/** The date and time on a clock in Israel at `instant`. */
export function israelNow(instant: Date): { readonly date: string; readonly time: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes): string => parts.find((p) => p.type === type)?.value ?? "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

/** `date` + `time`, moved by whole hours; may roll into another day. */
export function addHours(date: string, time: string, hours: number): { readonly date: string; readonly time: string } {
  const moved = new Date(new Date(`${date}T${time}:00Z`).getTime() + hours * HOUR_MS).toISOString();
  return { date: moved.slice(0, 10), time: moved.slice(11, 16) };
}

/** The instant (ms) at which a clock in Israel shows `date` and `time`. */
export function israelInstant(date: string, time: string): number {
  const asUtc = new Date(`${date}T${time}:00Z`).getTime();
  // Summer time first: when the clock goes back, an hour that happens twice means its first time.
  const match = [3, 2].map((offset) => asUtc - offset * HOUR_MS).find((instant) => {
    const shown = israelNow(new Date(instant));
    return shown.date === date && shown.time === time;
  });
  return match ?? asUtc - 2 * HOUR_MS; // an hour skipped when the clock goes forward
}
