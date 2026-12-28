/** The deterministic rules applied to whatever the AI found, before anything is shown. */

import { addDays, israelNow } from "./dates";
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

const DAYS_BEFORE = /^-P(\d+)D$/;

/** One whole-day reminder, as an event of its own. */
export interface ReminderEvent {
  readonly daysBefore: number;
  readonly event: CalendarEventItem;
}

/**
 * The event's day-based reminders as separate all-day events, because a Google
 * Calendar link can't carry reminders. Reminders whose day has passed are left out.
 */
export function reminderEvents(
  event: CalendarEventItem,
  now: Date,
  rules: Rules = DEFAULT_RULES,
): readonly ReminderEvent[] {
  const today = israelNow(now).date;
  return event.reminders.flatMap((offset) => {
    const daysBefore = Number(DAYS_BEFORE.exec(offset)?.[1] ?? 0);
    const date = addDays(event.startDate, -daysBefore);
    if (daysBefore === 0 || date < today) return [];
    const when = daysBefore === 1 ? "מחר" : `בעוד ${daysBefore} ימים`;
    return [
      {
        daysBefore,
        event: {
          id: `${event.id}-${daysBefore}d`,
          title: `תזכורת: ${when} ${plainTitle(event, rules)}`,
          category: "general" as const,
          startDate: date,
          endDate: date,
          isAllDay: true,
          reminders: [],
          ...(event.notes ? { notes: event.notes } : {}),
        },
      },
    ];
  });
}
