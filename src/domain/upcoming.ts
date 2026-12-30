/** What is ahead, from every saved message together. */

import { eventSignature, taskSignature } from "./deduplicator";
import type { CalendarEventItem, ChecklistTaskItem, SavedBundle } from "./models";

export type UpcomingItem = { readonly bundleId: string; readonly childId?: string } & (
  | { readonly kind: "event"; readonly event: CalendarEventItem }
  | { readonly kind: "task"; readonly task: ChecklistTaskItem }
);

export interface UpcomingDay {
  readonly date: string;
  readonly items: readonly UpcomingItem[];
}

export interface OverdueTask {
  readonly bundleId: string;
  readonly task: ChecklistTaskItem & { readonly dueDate: string };
}

const childOf = (childId: string | undefined) => (childId ? { childId } : {});

function itemsOf(bundle: SavedBundle, today: string): readonly (readonly [date: string, key: string, item: UpcomingItem])[] {
  const events = bundle.events
    .filter((event) => event.endDate >= today)
    .map((event) => {
      const item: UpcomingItem = { kind: "event", bundleId: bundle.id, event, ...childOf(event.childId) };
      // One that is already under way belongs to today.
      return [event.startDate < today ? today : event.startDate, eventSignature(event), item] as const;
    });
  const tasks = bundle.tasks.flatMap((task) => {
    if (task.completed || !task.dueDate || task.dueDate < today) return [];
    const item: UpcomingItem = { kind: "task", bundleId: bundle.id, task, ...childOf(task.childId) };
    // Ids of events repeat from one message to the next, so they say nothing here.
    const { eventId: _, ...rest } = task;
    return [[task.dueDate, taskSignature(rest), item] as const];
  });
  return [...events, ...tasks];
}

const hourOf = (item: UpcomingItem): string =>
  (item.kind === "event" ? !item.event.isAllDay && item.event.startTime : item.task.dueTime) || "";

/**
 * Events that haven't ended and dated tasks that aren't ticked, by day. What two
 * messages both say appears once, from the newer one. Within a day, whatever has no
 * hour comes first.
 */
export function upcomingDays(bundles: readonly SavedBundle[], today: string, childId?: string): readonly UpcomingDay[] {
  const seen = new Set<string>();
  const byDate = new Map<string, UpcomingItem[]>();
  for (const [date, key, item] of bundles.flatMap((bundle) => itemsOf(bundle, today))) {
    if (seen.has(key) || (childId && item.childId !== childId)) continue;
    seen.add(key);
    byDate.set(date, [...(byDate.get(date) ?? []), item]);
  }
  return [...byDate]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, items]) => ({ date, items: items.sort((a, b) => hourOf(a).localeCompare(hourOf(b))) }));
}

/** Tasks whose day has passed and that aren't ticked, longest overdue first; what two messages both say appears once. */
export function overdueTasks(bundles: readonly SavedBundle[], today: string, childId?: string): readonly OverdueTask[] {
  const seen = new Set<string>();
  const late: OverdueTask[] = [];
  for (const bundle of bundles) {
    for (const task of bundle.tasks) {
      if (task.completed || !task.dueDate || task.dueDate >= today || (childId && task.childId !== childId)) continue;
      const { eventId: _, ...rest } = task;
      const key = taskSignature(rest);
      if (seen.has(key)) continue;
      seen.add(key);
      late.push({ bundleId: bundle.id, task: { ...task, dueDate: task.dueDate } });
    }
  }
  return late.sort((a, b) => a.task.dueDate.localeCompare(b.task.dueDate));
}

/** Unticked tasks with no day and no event to give them one, the newer message first. */
export function undatedTasks(bundles: readonly SavedBundle[], childId?: string): readonly { readonly bundleId: string; readonly task: ChecklistTaskItem }[] {
  const seen = new Set<string>();
  return bundles.flatMap((bundle) =>
    bundle.tasks.flatMap((task) => {
      const isTied = bundle.events.some(({ id }) => id === task.eventId);
      if (task.completed || task.dueDate || isTied || (childId && task.childId !== childId)) return [];
      const { eventId: _, ...rest } = task;
      const key = taskSignature(rest);
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ bundleId: bundle.id, task }];
    }),
  );
}
