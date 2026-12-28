/** Removes items the AI returned twice for the same input. */

import type { CalendarEventItem, ChecklistTaskItem, ExtractedBundle } from "./models";

/** Letters and digits only, so punctuation, spacing and emoji don't make two titles differ. */
function normalize(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

/** FNV-1a, 32 bit: short, stable across runs and devices, and not meant to be secret. */
export function hash(text: string): string {
  let value = 0x811c9dc5;
  for (const char of text) {
    value ^= char.codePointAt(0) ?? 0;
    value = Math.imul(value, 0x01000193);
  }
  return (value >>> 0).toString(16).padStart(8, "0");
}

export function eventSignature(event: CalendarEventItem): string {
  return hash(["event", normalize(event.title), event.startDate, event.startTime ?? ""].join("|"));
}

export function taskSignature(task: ChecklistTaskItem): string {
  return hash(["task", normalize(task.title), task.category, task.dueDate ?? "", task.eventId ?? ""].join("|"));
}

/** Keep the first of each signature; tasks tied to a dropped event move to the one kept. */
export function deduplicate(bundle: ExtractedBundle): ExtractedBundle {
  const keptEvents = new Map<string, CalendarEventItem>();
  const survivorOf = new Map<string, string>();
  for (const event of bundle.events) {
    const signature = eventSignature(event);
    const kept = keptEvents.get(signature) ?? event;
    keptEvents.set(signature, kept);
    survivorOf.set(event.id, kept.id);
  }

  const keptTasks = new Map<string, ChecklistTaskItem>();
  for (const task of bundle.tasks) {
    const eventId = task.eventId && survivorOf.get(task.eventId);
    const moved = eventId ? { ...task, eventId } : task;
    const signature = taskSignature(moved);
    if (!keptTasks.has(signature)) keptTasks.set(signature, moved);
  }
  return { ...bundle, events: [...keptEvents.values()], tasks: [...keptTasks.values()] };
}
