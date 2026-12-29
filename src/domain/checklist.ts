/** How the checklist is grouped and worded, on screen and when shared. */

import { dayLabel } from "./dates";
import type { ChecklistTaskItem, ExtractedBundle } from "./models";
import { plainTitle } from "./ruleEngine";

export interface TaskGroup {
  readonly heading: string;
  readonly tasks: readonly ChecklistTaskItem[];
}

function eventOf(bundle: ExtractedBundle, task: ChecklistTaskItem) {
  return bundle.events.find((event) => event.id === task.eventId);
}

/** "לאימון", or "ל-Zoom" before a title that doesn't open with a Hebrew letter. */
function towards(title: string): string {
  return /^[א-ת]/.test(title) ? `ל${title}` : `ל-${title}`;
}

function headingOf(bundle: ExtractedBundle, task: ChecklistTaskItem): string {
  if (task.category === "payment") return "תשלומים";
  if (task.category === "action") return "לעשות";
  const event = eventOf(bundle, task);
  return event ? `להביא ${towards(plainTitle(event))}` : "להביא";
}

/** What to bring first (one group per event), then payments, then the rest. */
export function groupTasks(bundle: ExtractedBundle): readonly TaskGroup[] {
  return (["equipment", "payment", "action"] as const).flatMap((category) => {
    const byHeading = new Map<string, ChecklistTaskItem[]>();
    for (const task of bundle.tasks.filter((t) => t.category === category)) {
      const heading = headingOf(bundle, task);
      byHeading.set(heading, [...(byHeading.get(heading) ?? []), task]);
    }
    return [...byHeading].map(([heading, tasks]) => ({ heading, tasks }));
  });
}

/** The line under a task: when it is due, or what it is for. */
export function taskDetail(bundle: ExtractedBundle, task: ChecklistTaskItem): string {
  const event = eventOf(bundle, task);
  if (task.category === "equipment") {
    const date = event?.startDate ?? task.dueDate;
    return date ? dayLabel(date) : "";
  }
  if (task.dueDate) return `עד ${dayLabel(task.dueDate)}${task.dueTime ? ` ב-${task.dueTime}` : ""}`;
  return event ? `${towards(plainTitle(event))} ב${dayLabel(event.startDate)}` : "";
}
