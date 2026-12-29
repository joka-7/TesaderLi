/** When reminders ring, in Israel time, and reading them back from storage. */

import { addDays, israelInstant, israelNow } from "./dates";
import { REMINDER_UNITS, type CalendarEventItem, type Reminder, type ReminderUnit } from "./models";

/** Calendars take at most five reminders, up to four weeks ahead. */
export const MAX_REMINDERS = 5;
const MAX_DAYS = 28;

const MINUTE_MS = 60_000;
const UNIT_MINUTES: Readonly<Record<ReminderUnit, number>> = { minutes: 1, hours: 60, days: 24 * 60 };

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** How reminders were stored before they had hours of their own. */
const FIRST_FORMAT = /^-P(?:(\d+)D|T(\d+)H)$/;

export const isTime = (value: string): boolean => TIME.test(value);

function isWithin(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

/** A stored reminder, or `undefined` when it isn't one. */
export function readReminder(value: unknown): Reminder | undefined {
  if (typeof value === "string") {
    const [, days, hours] = FIRST_FORMAT.exec(value) ?? [];
    if (days) return { kind: "day", daysBefore: Number(days), time: days === "1" ? "21:00" : "09:00" };
    return hours ? { kind: "before", amount: Number(hours), unit: "hours" } : undefined;
  }
  if (typeof value !== "object" || value === null) return undefined;
  const { kind, daysBefore, time, amount, unit } = value as Record<string, unknown>;
  if (kind === "day" && isWithin(daysBefore, 0, MAX_DAYS) && typeof time === "string" && TIME.test(time)) {
    return { kind, daysBefore, time };
  }
  const knownUnit = REMINDER_UNITS.find((u) => u === unit);
  if (kind === "before" && knownUnit && isWithin(amount, 1, (MAX_DAYS * 24 * 60) / UNIT_MINUTES[knownUnit])) {
    return { kind, amount, unit: knownUnit };
  }
  return undefined;
}

function startInstant({ startDate, startTime, isAllDay }: CalendarEventItem): number {
  return israelInstant(startDate, isAllDay || !startTime ? "00:00" : startTime);
}

function ringsAt(event: CalendarEventItem, reminder: Reminder): number {
  if (reminder.kind === "day") {
    return israelInstant(addDays(event.startDate, -reminder.daysBefore), reminder.time);
  }
  const start = startInstant(event);
  if (reminder.unit !== "days") return start - reminder.amount * UNIT_MINUTES[reminder.unit] * MINUTE_MS;
  // "A day before 17:30" is 17:30 also when the clock changes in between.
  const { date, time } = israelNow(new Date(start));
  return israelInstant(addDays(date, -reminder.amount), time);
}

/**
 * Real minutes from the reminder to the start; negative for one that rings on
 * the day of an all-day event, which starts at midnight. Counting real minutes
 * keeps the hour right across a clock change.
 */
export function minutesBeforeStart(event: CalendarEventItem, reminder: Reminder): number {
  return (startInstant(event) - ringsAt(event, reminder)) / MINUTE_MS;
}

/** The reminders that are still ahead, earliest first, each moment once. */
export function upcomingReminders(event: CalendarEventItem, now: Date): readonly Reminder[] {
  const byMoment = new Map<number, Reminder>();
  for (const reminder of event.reminders) {
    const moment = ringsAt(event, reminder);
    if (moment > now.getTime() && !byMoment.has(moment)) byMoment.set(moment, reminder);
  }
  return [...byMoment].sort(([a], [b]) => a - b).map(([, reminder]) => reminder);
}
