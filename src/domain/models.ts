/** The app's own vocabulary. Dates are `YYYY-MM-DD` and times `HH:MM`, both in Israel time. */

export const EVENT_CATEGORIES = ["exam", "training", "school_event", "general"] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/** `study`: a shiur, a chavruta or a class. `trip`: a journey the family plans for itself. */
export const EVENT_PURPOSES = ["study", "trip"] as const;
export type EventPurpose = (typeof EVENT_PURPOSES)[number];

export const TASK_CATEGORIES = ["equipment", "payment", "action"] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export const REMINDER_UNITS = ["minutes", "hours", "days"] as const;
export type ReminderUnit = (typeof REMINDER_UNITS)[number];
/** Weeks are stored as days, and said as weeks. */
export type SpokenUnit = ReminderUnit | "weeks";

/** On a day, at an hour of its own: "3 days before, at 9:00". Zero days is the event's own day. */
export interface DayReminder {
  readonly kind: "day";
  readonly daysBefore: number;
  readonly time: string;
}

/** Counted back from the start: "2 hours before". */
export interface BeforeReminder {
  readonly kind: "before";
  readonly amount: number;
  readonly unit: ReminderUnit;
}

export type Reminder = DayReminder | BeforeReminder;

/** When an item last changed here, as an ISO instant. Two copies of the data are merged by it. */
export interface Stamped {
  readonly updatedAt?: string;
}

export interface Child extends Stamped {
  readonly id: string;
  readonly name: string;
}

export interface CalendarEventItem extends Stamped {
  readonly id: string;
  readonly title: string;
  readonly category: EventCategory;
  /** What else it is good for, when it is one of these. */
  readonly purpose?: EventPurpose;
  readonly startDate: string;
  /** The last day of the event, included in it. */
  readonly endDate: string;
  readonly startTime?: string;
  readonly endTime?: string;
  readonly isAllDay: boolean;
  readonly location?: string;
  readonly notes?: string;
  readonly reminders: readonly Reminder[];
  /** The child it is about. */
  readonly childId?: string;
}

export interface ChecklistTaskItem extends Stamped {
  readonly id: string;
  readonly title: string;
  readonly category: TaskCategory;
  readonly dueDate?: string;
  /** Only beside a `dueDate`. */
  readonly dueTime?: string;
  /** The event this task prepares for, when the message ties them together. */
  readonly eventId?: string;
  readonly completed: boolean;
  readonly childId?: string;
}

export interface ContactItem extends Stamped {
  readonly id: string;
  /** The number itself when the message gives no name. */
  readonly name: string;
  readonly role?: string;
  /** As `readPhone` writes it. */
  readonly phone?: string;
}

/** In the order of a walk through a supermarket. */
export const DEPARTMENTS = [
  "produce",
  "bakery",
  "dairy",
  "meat",
  "pantry",
  "frozen",
  "drinks",
  "cleaning",
  "pharmacy",
  "other",
] as const;
export type Department = (typeof DEPARTMENTS)[number];

export interface ShoppingItem extends Stamped {
  readonly id: string;
  readonly name: string;
  readonly amount: number;
  /** "ק\"ג", "חבילה"; left out for things simply counted. */
  readonly unit?: string;
  readonly department: Department;
  /** Shekels for one unit. */
  readonly price?: number;
  /** The user's own price, not an estimate. */
  readonly isOwnPrice?: boolean;
  readonly bought: boolean;
}

/** A price the user corrected once, for the next list. */
export interface KnownPrice extends Stamped {
  /** See `priceKey`. */
  readonly id: string;
  readonly price: number;
}

/** What was found in one input. */
export interface ExtractedBundle {
  readonly title: string;
  readonly events: readonly CalendarEventItem[];
  readonly tasks: readonly ChecklistTaskItem[];
  readonly contacts: readonly ContactItem[];
  readonly shopping: readonly ShoppingItem[];
  /** How many items the AI returned without a usable title or date. */
  readonly skipped: number;
}

/** An event the message names without its day, as in "practice moved to 17:30". */
export type UndatedEvent = Omit<CalendarEventItem, "startDate" | "endDate">;

/** What the AI's reply holds, before it is compared with what is already saved. */
export interface FoundBundle extends ExtractedBundle {
  readonly undated: readonly UndatedEvent[];
}

/** A bundle kept on the device, so its checklist can be ticked over time. */
export interface SavedBundle extends ExtractedBundle, Stamped {
  readonly id: string;
  /** ISO instant. */
  readonly createdAt: string;
  /** What was put straight into a connected calendar. */
  readonly added?: readonly AddedEvent[];
  /** Events here that look like a new version of one saved before. */
  readonly changes?: readonly EventChange[];
}

export interface EventChange {
  /** The event in this bundle. */
  readonly eventId: string;
  /** The saved event it seems to change. */
  readonly savedBundleId: string;
  readonly savedEventId: string;
  /** `updated`: the saved event took the change over, and the one here is gone. */
  readonly answer: "open" | "updated" | "kept";
}

/** One event as it was when it went into one calendar. */
export interface AddedEvent {
  readonly eventId: string;
  readonly calendarId: string;
  /** Fingerprint of the event's content at that moment. */
  readonly content: string;
}
