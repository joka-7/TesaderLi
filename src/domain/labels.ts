/** Hebrew wording for events and saved bundles. */

import { addDays, dayLabel, israelNow, shortDate } from "./dates";
import type { CalendarEventItem, ReminderOffset, SavedBundle } from "./models";
import { readOffset, upcomingReminders } from "./ruleEngine";

/** "יום רביעי 30.12, 17:30 עד 19:00" */
export function eventWhen(event: CalendarEventItem): string {
  const days =
    event.endDate === event.startDate
      ? dayLabel(event.startDate)
      : `${dayLabel(event.startDate)} עד ${dayLabel(event.endDate)}`;
  if (event.isAllDay || !event.startTime) return `${days}, כל היום`;
  return `${days}, ${event.startTime}${event.endTime ? ` עד ${event.endTime}` : ""}`;
}

/** One, two and many, the way Hebrew counts them. */
function count(amount: number, one: string, two: string, many: string): string {
  if (amount === 1) return one;
  return amount === 2 ? two : `${amount} ${many}`;
}

function reminderLabel(offset: ReminderOffset): string {
  const { days, hours } = readOffset(offset);
  return `${days > 0 ? count(days, "יום", "יומיים", "ימים") : count(hours, "שעה", "שעתיים", "שעות")} לפני`;
}

/** "תזכורת 3 ימים לפני ויום לפני"; empty when none is still ahead. */
export function remindersLabel(event: CalendarEventItem, now: Date): string {
  const labels = upcomingReminders(event, now).map(reminderLabel);
  return labels.length > 0 ? `תזכורת ${labels.join(" ו")}` : "";
}

function savedOn(bundle: SavedBundle, now: Date): string {
  const today = israelNow(now).date;
  const date = israelNow(new Date(bundle.createdAt)).date;
  if (date === today) return "היום";
  return date === addDays(today, -1) ? "אתמול" : shortDate(date);
}

/** "אתמול, 2 אירועים" */
export function bundleCaption(bundle: SavedBundle, now: Date): string {
  const found = bundle.events.length;
  const events = found === 1 ? "אירוע אחד" : `${found} אירועים`;
  return found === 0 ? savedOn(bundle, now) : `${savedOn(bundle, now)}, ${events}`;
}

/** "נשארה משימה אחת"; empty for a bundle that has no tasks. */
export function tasksLeftLabel(bundle: SavedBundle): string {
  if (bundle.tasks.length === 0) return "";
  const left = bundle.tasks.filter((task) => !task.completed).length;
  if (left === 0) return "הכול בוצע";
  return left === 1 ? "נשארה משימה אחת" : `נשארו ${left} משימות`;
}
