/** The app's own vocabulary. Dates are `YYYY-MM-DD` and times `HH:MM`, both in Israel time. */

export const EVENT_CATEGORIES = ["exam", "training", "school_event", "general"] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const TASK_CATEGORIES = ["equipment", "payment", "action"] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

/** How long before the start to remind, as an RFC 5545 trigger. */
export type ReminderOffset = `-P${number}D` | `-PT${number}H`;

export interface CalendarEventItem {
  readonly id: string;
  readonly title: string;
  readonly category: EventCategory;
  readonly startDate: string;
  /** The last day of the event, included in it. */
  readonly endDate: string;
  readonly startTime?: string;
  readonly endTime?: string;
  readonly isAllDay: boolean;
  readonly location?: string;
  readonly notes?: string;
  readonly reminders: readonly ReminderOffset[];
}

export interface ChecklistTaskItem {
  readonly id: string;
  readonly title: string;
  readonly category: TaskCategory;
  readonly dueDate?: string;
  /** The event this task prepares for, when the message ties them together. */
  readonly eventId?: string;
  readonly completed: boolean;
}

/** What was found in one input. */
export interface ExtractedBundle {
  readonly title: string;
  readonly events: readonly CalendarEventItem[];
  readonly tasks: readonly ChecklistTaskItem[];
  /** How many items the AI returned without a usable title or date. */
  readonly skipped: number;
}

/** A bundle kept on the device, so its checklist can be ticked over time. */
export interface SavedBundle extends ExtractedBundle {
  readonly id: string;
  /** ISO instant. */
  readonly createdAt: string;
  /** What was put straight into a connected calendar. */
  readonly added?: readonly AddedEvent[];
}

/** One event as it was when it went into one calendar. */
export interface AddedEvent {
  readonly eventId: string;
  readonly calendarId: string;
  /** Fingerprint of the event's content at that moment. */
  readonly content: string;
}
