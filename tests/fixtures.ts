import type {
  BeforeReminder,
  CalendarEventItem,
  ChecklistTaskItem,
  DayReminder,
  ExtractedBundle,
  ReminderUnit,
  SavedBundle,
} from "../src/domain/models";

/** Monday 28.12.2026, 23:30 in Israel: still 28.12 there, and in UTC. */
export const NOW = new Date("2026-12-28T21:30:00Z");

export const day = (daysBefore: number, time: string): DayReminder => ({ kind: "day", daysBefore, time });
export const before = (amount: number, unit: ReminderUnit): BeforeReminder => ({ kind: "before", amount, unit });

export function event(overrides: Partial<CalendarEventItem> = {}): CalendarEventItem {
  return {
    id: "e1",
    title: "טיול שנתי",
    category: "general",
    startDate: "2027-01-07",
    endDate: "2027-01-07",
    isAllDay: true,
    reminders: [],
    ...overrides,
  };
}

export function timed(overrides: Partial<CalendarEventItem> = {}): CalendarEventItem {
  return event({
    title: "אימון",
    category: "training",
    startDate: "2026-12-30",
    endDate: "2026-12-30",
    startTime: "17:30",
    isAllDay: false,
    ...overrides,
  });
}

export function task(overrides: Partial<ChecklistTaskItem> = {}): ChecklistTaskItem {
  return { id: "t1", title: "מים", category: "equipment", completed: false, ...overrides };
}

export function bundle(overrides: Partial<ExtractedBundle> = {}): ExtractedBundle {
  return { title: "הודעה", events: [], tasks: [], contacts: [], shopping: [], skipped: 0, ...overrides };
}

export function saved(id: string, overrides: Partial<SavedBundle> = {}): SavedBundle {
  return { ...bundle(), id, createdAt: "2026-12-28T21:30:00.000Z", ...overrides };
}

/** What an AI returns for the sample message in the sketch. */
export const REPLY = JSON.stringify({
  title: "עדכון מהכיתה",
  events: [
    { title: "אימון", category: "training", startDate: "2026-12-30", endDate: null, startTime: "17:30", endTime: null, location: "אולם הפיס", notes: null },
    { title: "מבחן בחשבון", category: "exam", startDate: "2027-01-03", endDate: null, startTime: null, endTime: null, location: null, notes: "שברים" },
    { title: "טיול שנתי", category: "school_event", startDate: "2027-01-07", endDate: null, startTime: null, endTime: null, location: null, notes: null },
  ],
  tasks: [
    { title: "בקבוק מים", category: "equipment", dueDate: null, event: "אימון" },
    { title: "נעלי ספורט", category: "equipment", dueDate: null, event: "אימון" },
    { title: "85 ₪ לטיול השנתי", category: "payment", dueDate: "2027-01-03", event: "טיול שנתי" },
    { title: "להחזיר אישור הורים חתום", category: "action", dueDate: null, event: "טיול שנתי" },
  ],
});
