/** Hebrew wording for events and saved bundles. */

import { addDays, dayLabel, israelNow, shortDate } from "./dates";
import type { CalendarEventItem, SavedBundle } from "./models";

/** "יום רביעי 30.12, 17:30 עד 19:00" */
export function eventWhen(event: CalendarEventItem): string {
  const days =
    event.endDate === event.startDate
      ? dayLabel(event.startDate)
      : `${dayLabel(event.startDate)} עד ${dayLabel(event.endDate)}`;
  if (event.isAllDay || !event.startTime) return `${days}, כל היום`;
  return `${days}, ${event.startTime}${event.endTime ? ` עד ${event.endTime}` : ""}`;
}

/** "3 ימים לפני", "יום לפני" */
export function daysBeforeLabel(days: number): string {
  return days === 1 ? "יום לפני" : `${days} ימים לפני`;
}

function savedOn(bundle: SavedBundle, now: Date): string {
  const today = israelNow(now).date;
  const date = israelNow(new Date(bundle.createdAt)).date;
  if (date === today) return "היום";
  return date === addDays(today, -1) ? "אתמול" : shortDate(date);
}

/** "אתמול, 2 אירועים" */
export function bundleCaption(bundle: SavedBundle, now: Date): string {
  const count = bundle.events.length;
  const events = count === 1 ? "אירוע אחד" : `${count} אירועים`;
  return count === 0 ? savedOn(bundle, now) : `${savedOn(bundle, now)}, ${events}`;
}

/** "נשארה משימה אחת"; empty for a bundle that has no tasks. */
export function tasksLeftLabel(bundle: SavedBundle): string {
  if (bundle.tasks.length === 0) return "";
  const left = bundle.tasks.filter((task) => !task.completed).length;
  if (left === 0) return "הכול בוצע";
  return left === 1 ? "נשארה משימה אחת" : `נשארו ${left} משימות`;
}
