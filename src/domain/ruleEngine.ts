/** The deterministic rules applied to whatever the AI found, before anything is shown. */

import { deduplicate } from "./deduplicator";
import type { CalendarEventItem, ExtractedBundle, Reminder } from "./models";

/** The reminders a new event starts with. The user can change these in the settings. */
export interface ReminderDefaults {
  /** All-day events, and exams also when they have an hour. Stored under its first name. */
  readonly exam: readonly Reminder[];
  /** Any other event that has an hour. */
  readonly timed: readonly Reminder[];
}

export interface Rules {
  readonly examPrefix: string;
  readonly reminders: ReminderDefaults;
}

export const DEFAULT_RULES: Rules = {
  examPrefix: "📝 ",
  reminders: {
    exam: [
      { kind: "day", daysBefore: 3, time: "09:00" },
      { kind: "day", daysBefore: 1, time: "21:00" },
    ],
    timed: [{ kind: "before", amount: 2, unit: "hours" }],
  },
};

/** What an event of this sort starts with. */
export function defaultReminders(
  { category, isAllDay }: Pick<CalendarEventItem, "category" | "isAllDay">,
  { exam, timed }: ReminderDefaults,
): readonly Reminder[] {
  return isAllDay || category === "exam" ? exam : timed;
}

/** The event's title without the exam prefix, for use inside a sentence. */
export function plainTitle(event: Pick<CalendarEventItem, "title">, rules: Rules = DEFAULT_RULES): string {
  const prefix = rules.examPrefix.trim();
  return prefix && event.title.startsWith(prefix) ? event.title.slice(prefix.length).trim() : event.title;
}

function applyToEvent(event: CalendarEventItem, rules: Rules): CalendarEventItem {
  const title = event.category === "exam" ? `${rules.examPrefix}${plainTitle(event, rules)}` : event.title;
  // An exam with no stated hour is an all-day event, like anything else without
  // one; an hour the teacher did give is kept.
  const isAllDay = event.isAllDay || !event.startTime;
  return { ...event, title, isAllDay, reminders: defaultReminders({ ...event, isAllDay }, rules.reminders) };
}

export function applyRules<T extends ExtractedBundle>(bundle: T, rules: Rules = DEFAULT_RULES): T {
  return deduplicate({ ...bundle, events: bundle.events.map((event) => applyToEvent(event, rules)) });
}
