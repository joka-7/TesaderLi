/** Hebrew wording for events and saved bundles. */

import { addDays, dayLabel, israelNow, shortDate } from "./dates";
import type { CalendarEventItem, Reminder, ReminderUnit, SavedBundle } from "./models";
import { upcomingReminders } from "./reminders";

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

const UNIT_WORDS: Readonly<Record<ReminderUnit, readonly [one: string, two: string, many: string]>> = {
  minutes: ["דקה", "שתי דקות", "דקות"],
  hours: ["שעה", "שעתיים", "שעות"],
  days: ["יום", "יומיים", "ימים"],
};

/** "שעתיים לפני", "3 ימים לפני" */
export function beforeLabel(amount: number, unit: ReminderUnit): string {
  return `${count(amount, ...UNIT_WORDS[unit])} לפני`;
}

/** "3 ימים לפני"; "ביום עצמו" for the event's own day. */
export function daysBeforeLabel(days: number): string {
  return days === 0 ? "ביום עצמו" : beforeLabel(days, "days");
}

function reminderLabel(reminder: Reminder): string {
  return reminder.kind === "day"
    ? `${daysBeforeLabel(reminder.daysBefore)} ב-${reminder.time.replace(/^0/, "")}`
    : beforeLabel(reminder.amount, reminder.unit);
}

/** "תזכורת 3 ימים לפני ב-9:00 ויום לפני ב-21:00" */
export function remindersLabel(event: CalendarEventItem, now: Date): string {
  if (event.reminders.length === 0) return "בלי תזכורת";
  const labels = upcomingReminders(event, now).map(reminderLabel);
  if (labels.length === 0) return "זמן התזכורת עבר";
  const last = labels.at(-1) ?? "";
  if (labels.length === 1) return `תזכורת ${last}`;
  // Hebrew joins "and" to a word, but needs a hyphen before a digit.
  return `תזכורת ${labels.slice(0, -1).join(", ")} ו${/^\d/.test(last) ? "-" : ""}${last}`;
}

function savedOn(bundle: SavedBundle, now: Date): string {
  const today = israelNow(now).date;
  const date = israelNow(new Date(bundle.createdAt)).date;
  if (date === today) return "היום";
  return date === addDays(today, -1) ? "אתמול" : shortDate(date);
}

/** "אתמול, 2 אירועים"; "אתמול, רשימת קניות" */
export function bundleCaption(bundle: SavedBundle, now: Date): string {
  const found = bundle.events.length;
  const events = found === 1 ? "אירוע אחד" : `${found} אירועים`;
  if (found > 0) return `${savedOn(bundle, now)}, ${events}`;
  return bundle.shopping.length > 0 ? `${savedOn(bundle, now)}, רשימת קניות` : savedOn(bundle, now);
}

/** "נשארה משימה אחת"; empty for a bundle that has no tasks. */
export function tasksLeftLabel(bundle: SavedBundle): string {
  if (bundle.tasks.length === 0) return "";
  const left = bundle.tasks.filter((task) => !task.completed).length;
  if (left === 0) return "הכול בוצע";
  return left === 1 ? "נשארה משימה אחת" : `נשארו ${left} משימות`;
}
