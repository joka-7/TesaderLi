import { addDays, daysBetween } from "./dates";
import type { CalendarEventItem } from "./models";
import { withReminders } from "./ruleEngine";

/** What the edit form holds; an empty string means the field was left empty. */
export interface EventEdit {
  readonly title: string;
  readonly startDate: string;
  readonly isAllDay: boolean;
  readonly startTime: string;
  readonly endTime: string;
  readonly location: string;
  readonly notes: string;
}

/** Apply an edit. A longer event keeps its length when its first day moves. */
export function editEvent(event: CalendarEventItem, edit: EventEdit): CalendarEventItem {
  const isAllDay = edit.isAllDay || !edit.startTime;
  const location = edit.location.trim();
  const notes = edit.notes.trim();
  return withReminders({
    id: event.id,
    category: event.category,
    title: edit.title.trim() || event.title,
    startDate: edit.startDate,
    endDate: addDays(edit.startDate, daysBetween(event.startDate, event.endDate)),
    isAllDay,
    reminders: [],
    ...(isAllDay ? {} : { startTime: edit.startTime, ...(edit.endTime ? { endTime: edit.endTime } : {}) }),
    ...(location ? { location } : {}),
    ...(notes ? { notes } : {}),
  });
}
