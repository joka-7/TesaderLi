/** How events and saved bundles are worded. */

import { t } from "../i18n";
import { addDays, dayLabel, israelNow, shortDate } from "./dates";
import type { BeforeReminder, CalendarEventItem, Reminder, SavedBundle } from "./models";
import { upcomingReminders } from "./reminders";

/** "יום רביעי 30.12, 17:30 עד 19:00" */
export function eventWhen({ startDate, endDate, startTime, endTime, isAllDay }: CalendarEventItem): string {
  const days = endDate === startDate ? dayLabel(startDate) : t.dates.days(dayLabel(startDate), dayLabel(endDate));
  if (isAllDay || !startTime) return `${days}, ${t.dates.allDay}`;
  return `${days}, ${endTime ? t.dates.hours(startTime, endTime) : startTime}`;
}

/** "3 ימים לפני"; "ביום עצמו" for the event's own day. */
export function daysBeforeLabel(days: number): string {
  if (days === 0) return t.reminders.sameDay;
  return days % 7 === 0 ? t.reminders.before(days / 7, "weeks") : t.reminders.before(days, "days");
}

function beforeLabel({ amount, unit }: BeforeReminder): string {
  if (amount === 0) return t.reminders.atStart;
  return unit === "days" ? daysBeforeLabel(amount) : t.reminders.before(amount, unit);
}

function reminderLabel(reminder: Reminder): string {
  return reminder.kind === "day"
    ? t.reminders.at(daysBeforeLabel(reminder.daysBefore), reminder.time.replace(/^0/, ""))
    : beforeLabel(reminder);
}

/** "תזכורת 3 ימים לפני ב-9:00 ויום לפני ב-21:00" */
export function remindersLabel(event: CalendarEventItem, now: Date): string {
  if (event.reminders.length === 0) return t.reminders.none;
  const labels = upcomingReminders(event, now).map(reminderLabel);
  return labels.length === 0 ? t.reminders.passed : t.reminders.all(labels);
}

function savedOn(bundle: SavedBundle, now: Date): string {
  const today = israelNow(now).date;
  const date = israelNow(new Date(bundle.createdAt)).date;
  if (date === today) return t.dates.today;
  return date === addDays(today, -1) ? t.dates.yesterday : shortDate(date);
}

/** "אתמול, 2 אירועים"; "אתמול, רשימת קניות" */
export function bundleCaption(bundle: SavedBundle, now: Date): string {
  const found = bundle.events.length;
  if (found > 0) return `${savedOn(bundle, now)}, ${t.bundle.events(found)}`;
  return bundle.shopping.length > 0 ? `${savedOn(bundle, now)}, ${t.bundle.shopping}` : savedOn(bundle, now);
}

/** "נשארה משימה אחת"; empty for a bundle that has no tasks. */
export function tasksLeftLabel(bundle: SavedBundle): string {
  if (bundle.tasks.length === 0) return "";
  const left = bundle.tasks.filter((task) => !task.completed).length;
  return left === 0 ? t.bundle.allDone : t.bundle.tasksLeft(left);
}
