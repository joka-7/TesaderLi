/** The apps by the same maker that an item can be handed to, and what fits which. */

import type { CalendarEventItem, ChecklistTaskItem, ExtractedBundle } from "./models";

export const LINKED_APPS = ["kandone", "azkavanu", "stepbylearn", "appmytrip"] as const;
export type LinkedApp = (typeof LINKED_APPS)[number];

/** The app an event's card offers, if any. */
export function appForEvent(event: CalendarEventItem): LinkedApp | undefined {
  if (event.category === "exam") return "stepbylearn";
  // A meeting there has to start at some hour.
  return event.purpose === "study" && !event.isAllDay ? "azkavanu" : undefined;
}

export const isTrip = ({ events }: ExtractedBundle): boolean => events.some(({ purpose }) => purpose === "trip");

export const openTasks = ({ tasks }: ExtractedBundle): readonly ChecklistTaskItem[] => tasks.filter((task) => !task.completed);
