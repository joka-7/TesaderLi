/** The deterministic rules applied to whatever the AI found, before anything is shown. */

import { addHours, israelNow } from "./dates";
import { deduplicate } from "./deduplicator";
import type { CalendarEventItem, EventCategory, ExtractedBundle, ReminderOffset } from "./models";

export interface Rules {
  readonly examPrefix: string;
  readonly examReminders: readonly ReminderOffset[];
  readonly timedReminders: Readonly<Partial<Record<EventCategory, readonly ReminderOffset[]>>>;
}

export const DEFAULT_RULES: Rules = {
  examPrefix: "📝 ",
  examReminders: ["-P3D", "-P1D"],
  timedReminders: { training: ["-PT2H"], school_event: ["-PT2H"] },
};

/** The reminders an event should carry as it stands now; run again after an edit. */
export function withReminders(event: CalendarEventItem, rules: Rules = DEFAULT_RULES): CalendarEventItem {
  if (event.category === "exam") return { ...event, reminders: rules.examReminders };
  return { ...event, reminders: event.isAllDay ? [] : (rules.timedReminders[event.category] ?? []) };
}

/** The event's title without the exam prefix, for use inside a sentence. */
export function plainTitle(event: CalendarEventItem, rules: Rules = DEFAULT_RULES): string {
  const prefix = rules.examPrefix.trim();
  return prefix && event.title.startsWith(prefix) ? event.title.slice(prefix.length).trim() : event.title;
}

function applyToEvent(event: CalendarEventItem, rules: Rules): CalendarEventItem {
  const title = event.category === "exam" ? `${rules.examPrefix}${plainTitle(event, rules)}` : event.title;
  // An exam with no stated hour is an all-day event, like anything else without
  // one; an hour the teacher did give is kept.
  return withReminders({ ...event, title, isAllDay: event.isAllDay || !event.startTime }, rules);
}

export function applyRules(bundle: ExtractedBundle, rules: Rules = DEFAULT_RULES): ExtractedBundle {
  return deduplicate({ ...bundle, events: bundle.events.map((event) => applyToEvent(event, rules)) });
}

const OFFSET = /^-P(?:(\d+)D|T(\d+)H)$/;

/** How long before the start a reminder comes. */
export function readOffset(offset: ReminderOffset): { readonly days: number; readonly hours: number } {
  const [, days = 0, hours = 0] = OFFSET.exec(offset) ?? [];
  return { days: Number(days), hours: Number(hours) };
}

/** The event's reminders whose moment hasn't passed. An all-day event starts at midnight. */
export function upcomingReminders(event: CalendarEventItem, now: Date): readonly ReminderOffset[] {
  const current = israelNow(now);
  const start = event.isAllDay || !event.startTime ? "00:00" : event.startTime;
  return event.reminders.filter((offset) => {
    const { days, hours } = readOffset(offset);
    const moment = addHours(event.startDate, start, -(days * 24 + hours));
    return `${moment.date}T${moment.time}` > `${current.date}T${current.time}`;
  });
}
