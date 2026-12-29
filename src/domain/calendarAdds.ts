/** Keeps track of which events already went into which connected calendar. */

import { hash } from "./deduplicator";
import type { CalendarEventItem, SavedBundle } from "./models";

/** `changed`: it is in the calendar, but was edited here since. */
export type AddState = "new" | "added" | "changed";

function contentOf(event: CalendarEventItem): string {
  const { title, startDate, endDate, startTime, endTime, isAllDay, location, notes, reminders } = event;
  return hash(JSON.stringify([title, startDate, endDate, startTime, endTime, isAllDay, location, notes, reminders]));
}

export function addStateOf(bundle: SavedBundle, event: CalendarEventItem, calendarId: string): AddState {
  const record = bundle.added?.find((a) => a.eventId === event.id && a.calendarId === calendarId);
  if (!record) return "new";
  return record.content === contentOf(event) ? "added" : "changed";
}

export function markAdded(bundle: SavedBundle, event: CalendarEventItem, calendarId: string): SavedBundle {
  const others = (bundle.added ?? []).filter((a) => a.eventId !== event.id || a.calendarId !== calendarId);
  return { ...bundle, added: [...others, { eventId: event.id, calendarId, content: contentOf(event) }] };
}
