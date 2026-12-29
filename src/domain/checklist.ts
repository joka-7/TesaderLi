/** How the checklist is grouped and worded, on screen and when shared. */

import { t } from "../i18n";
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

function headingOf(bundle: ExtractedBundle, task: ChecklistTaskItem): string {
  const event = task.category === "equipment" ? eventOf(bundle, task) : undefined;
  return event ? t.tasks.bringTo(plainTitle(event)) : t.tasks.headings[task.category];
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
  if (task.dueDate) return t.tasks.until(dayLabel(task.dueDate), task.dueTime);
  return event ? t.tasks.forEvent(plainTitle(event), dayLabel(event.startDate)) : "";
}
