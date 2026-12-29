/** When an event starts and ends, in the terms both calendar formats use. */

import { addDays, addHours } from "./dates";
import type { CalendarEventItem } from "./models";

export interface Moment {
  readonly date: string;
  readonly time: string;
}

export type EventRange =
  /** `endDate` is the day after the last one, as calendars expect. */
  | { readonly kind: "all-day"; readonly startDate: string; readonly endDate: string }
  | { readonly kind: "timed"; readonly start: Moment; readonly end: Moment };

const DEFAULT_HOURS = 1;

export function rangeOf(event: CalendarEventItem): EventRange {
  const { startDate, endDate, startTime, endTime } = event;
  if (event.isAllDay || !startTime) return { kind: "all-day", startDate, endDate: addDays(endDate, 1) };

  const start = { date: startDate, time: startTime };
  if (!endTime) return { kind: "timed", start, end: addHours(endDate, startTime, DEFAULT_HOURS) };
  const pastMidnight = endDate === startDate && endTime <= startTime;
  return { kind: "timed", start, end: { date: pastMidnight ? addDays(endDate, 1) : endDate, time: endTime } };
}
