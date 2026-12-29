import type { CalendarEventItem, ChecklistTaskItem } from "./models";
import type { ReminderDefaults } from "./ruleEngine";

const PREFIX = { payment: "לשלם: ", equipment: "להביא: ", action: "" } as const;

/** A dated task as a calendar event, or `undefined` for one with no date. */
export function taskEvent(task: ChecklistTaskItem, { timed }: ReminderDefaults): CalendarEventItem | undefined {
  const { dueDate, dueTime, childId } = task;
  if (!dueDate) return undefined;
  return {
    id: `task-${task.id}`,
    title: `${PREFIX[task.category]}${task.title}`,
    category: "general",
    startDate: dueDate,
    endDate: dueDate,
    isAllDay: !dueTime,
    ...(dueTime ? { startTime: dueTime } : {}),
    // The evening before, while there is still time to do it.
    reminders: dueTime ? timed : [{ kind: "day", daysBefore: 1, time: "21:00" }],
    ...(childId ? { childId } : {}),
  };
}
