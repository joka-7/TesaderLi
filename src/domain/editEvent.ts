import { addDays, daysBetween } from "./dates";
import type { CalendarEventItem, Reminder } from "./models";
import { defaultReminders, type ReminderDefaults } from "./ruleEngine";

/** What the edit form holds; an empty string means the field was left empty. */
export interface EventEdit {
  readonly title: string;
  readonly startDate: string;
  readonly isAllDay: boolean;
  readonly startTime: string;
  readonly endTime: string;
  readonly location: string;
  readonly notes: string;
  readonly childId: string;
}

/**
 * The event's own reminders stay. Only an event that gained or lost its hour,
 * and has none that still fit, starts over from the defaults.
 */
function remindersAfter(event: CalendarEventItem, isAllDay: boolean, defaults: ReminderDefaults): readonly Reminder[] {
  if (isAllDay === event.isAllDay) return event.reminders;
  // "Two hours before" means nothing without an hour; a day and an hour always do.
  const fitting = isAllDay ? event.reminders.filter(({ kind }) => kind === "day") : event.reminders;
  return fitting.length > 0 ? fitting : defaultReminders({ category: event.category, isAllDay }, defaults);
}

/** Apply an edit. A longer event keeps its length when its first day moves. */
export function editEvent(event: CalendarEventItem, edit: EventEdit, defaults: ReminderDefaults): CalendarEventItem {
  const isAllDay = edit.isAllDay || !edit.startTime;
  const location = edit.location.trim();
  const notes = edit.notes.trim();
  return {
    id: event.id,
    category: event.category,
    ...(event.purpose ? { purpose: event.purpose } : {}),
    title: edit.title.trim() || event.title,
    startDate: edit.startDate,
    endDate: addDays(edit.startDate, daysBetween(event.startDate, event.endDate)),
    isAllDay,
    reminders: remindersAfter(event, isAllDay, defaults),
    ...(isAllDay ? {} : { startTime: edit.startTime, ...(edit.endTime ? { endTime: edit.endTime } : {}) }),
    ...(location ? { location } : {}),
    ...(notes ? { notes } : {}),
    ...(edit.childId ? { childId: edit.childId } : {}),
  };
}
