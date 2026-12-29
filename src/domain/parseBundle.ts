/**
 * Turns an AI's raw reply into a bundle, or refuses it. Nothing upstream
 * enforces a schema, and a reply pasted from a free chat can hold anything.
 */

import { isIsoDate } from "./dates";
import {
  EVENT_CATEGORIES,
  TASK_CATEGORIES,
  type CalendarEventItem,
  type ChecklistTaskItem,
  type EventCategory,
  type ExtractedBundle,
  type TaskCategory,
} from "./models";

export type InvalidReplyReason = "not-json" | "wrong-shape";

export class InvalidReplyError extends Error {
  readonly reason: InvalidReplyReason;

  constructor(reason: InvalidReplyReason) {
    super(`The AI's reply can't be used: ${reason}`);
    this.name = "InvalidReplyError";
    this.reason = reason;
  }
}

type Fields = Readonly<Record<string, unknown>>;

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The JSON object inside the reply, whatever text or code fence surrounds it. */
function readJson(reply: string): unknown {
  const start = reply.indexOf("{");
  const end = reply.lastIndexOf("}");
  if (start === -1 || end < start) throw new InvalidReplyError("not-json");
  try {
    return JSON.parse(reply.slice(start, end + 1));
  } catch {
    throw new InvalidReplyError("not-json");
  }
}

function readText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function readDate(value: unknown): string | undefined {
  const text = readText(value);
  return text && isIsoDate(text) ? text : undefined;
}

function readTime(value: unknown): string | undefined {
  const [, hours, minutes] = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(readText(value) ?? "") ?? [];
  if (!hours || !minutes || Number(hours) > 23 || Number(minutes) > 59) return undefined;
  return `${hours.padStart(2, "0")}:${minutes}`;
}

/** A missing list is an empty one; anything else that isn't a list is a wrong reply. */
function readList(value: unknown): readonly unknown[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new InvalidReplyError("wrong-shape");
  return value;
}

function readEvent(raw: unknown, id: string): CalendarEventItem | undefined {
  if (!isFields(raw)) return undefined;
  const title = readText(raw["title"]);
  const startDate = readDate(raw["startDate"]);
  if (!title || !startDate) return undefined;

  const endDate = readDate(raw["endDate"]);
  const startTime = readTime(raw["startTime"]);
  const endTime = readTime(raw["endTime"]);
  const location = readText(raw["location"]);
  const notes = readText(raw["notes"]);
  return {
    id,
    title,
    category: EVENT_CATEGORIES.find((c): c is EventCategory => c === raw["category"]) ?? "general",
    startDate,
    endDate: endDate && endDate > startDate ? endDate : startDate,
    isAllDay: !startTime,
    reminders: [],
    ...(startTime ? { startTime } : {}),
    ...(startTime && endTime ? { endTime } : {}),
    ...(location ? { location } : {}),
    ...(notes ? { notes } : {}),
  };
}

function readTask(raw: unknown, id: string, events: readonly CalendarEventItem[]): ChecklistTaskItem | undefined {
  if (!isFields(raw)) return undefined;
  const title = readText(raw["title"]);
  if (!title) return undefined;

  const dueDate = readDate(raw["dueDate"]);
  const eventTitle = readText(raw["event"]);
  const eventId = events.find((event) => event.title === eventTitle)?.id;
  return {
    id,
    title,
    category: TASK_CATEGORIES.find((c): c is TaskCategory => c === raw["category"]) ?? "action",
    completed: false,
    ...(dueDate ? { dueDate } : {}),
    ...(eventId ? { eventId } : {}),
  };
}

const isPresent = <T>(item: T | undefined): item is T => item !== undefined;

/**
 * Raises:
 *   InvalidReplyError: the reply holds no JSON, isn't the shape that was asked
 *     for, or holds items of which none is usable.
 */
export function parseBundle(reply: string): ExtractedBundle {
  const raw = readJson(reply);
  if (!isFields(raw) || !("events" in raw || "tasks" in raw)) throw new InvalidReplyError("wrong-shape");

  const rawEvents = readList(raw["events"]);
  const rawTasks = readList(raw["tasks"]);
  const events = rawEvents.map((item, index) => readEvent(item, `e${index + 1}`)).filter(isPresent);
  const tasks = rawTasks.map((item, index) => readTask(item, `t${index + 1}`, events)).filter(isPresent);

  const found = events.length + tasks.length;
  const skipped = rawEvents.length + rawTasks.length - found;
  if (found === 0 && skipped > 0) throw new InvalidReplyError("wrong-shape");

  const title = readText(raw["title"]) ?? events[0]?.title ?? tasks[0]?.title ?? "";
  return { title, events, tasks, skipped };
}
