/**
 * Turns an AI's raw reply into a bundle, or refuses it. Nothing upstream
 * enforces a schema, and a reply pasted from a free chat can hold anything.
 */

import { t } from "../i18n";
import { isIsoDate } from "./dates";
import { normalize } from "./deduplicator";
import {
  DEPARTMENTS,
  EVENT_CATEGORIES,
  EVENT_PURPOSES,
  TASK_CATEGORIES,
  type CalendarEventItem,
  type ChecklistTaskItem,
  type Child,
  type ContactItem,
  type FoundBundle,
  type ShoppingItem,
  type UndatedEvent,
} from "./models";
import { phoneLabel, readPhone } from "./phone";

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

function readAmount(value: unknown): number | undefined {
  const amount = typeof value === "string" ? Number(value) : value;
  return typeof amount === "number" && Number.isFinite(amount) && amount > 0 ? amount : undefined;
}

function readChildId(value: unknown, children: readonly Child[]): { readonly childId?: string } {
  const name = normalize(readText(value) ?? "");
  const child = name ? children.find((c) => normalize(c.name) === name) : undefined;
  return child ? { childId: child.id } : {};
}

function readEvent(raw: unknown, id: string, children: readonly Child[]): CalendarEventItem | UndatedEvent | undefined {
  if (!isFields(raw)) return undefined;
  const title = readText(raw["title"]);
  if (!title) return undefined;

  const startDate = readDate(raw["startDate"]);
  const endDate = readDate(raw["endDate"]);
  const startTime = readTime(raw["startTime"]);
  const endTime = readTime(raw["endTime"]);
  const location = readText(raw["location"]);
  const notes = readText(raw["notes"]);
  const purpose = EVENT_PURPOSES.find((p) => p === raw["purpose"]);
  return {
    id,
    title,
    category: EVENT_CATEGORIES.find((c) => c === raw["category"]) ?? "general",
    ...(purpose ? { purpose } : {}),
    ...(startDate ? { startDate, endDate: endDate && endDate > startDate ? endDate : startDate } : {}),
    isAllDay: !startTime,
    reminders: [],
    ...(startTime ? { startTime } : {}),
    ...(startTime && endTime ? { endTime } : {}),
    ...(location ? { location } : {}),
    ...(notes ? { notes } : {}),
    ...readChildId(raw["child"], children),
  };
}

const isDated = (event: CalendarEventItem | UndatedEvent): event is CalendarEventItem => "startDate" in event;

function readTask(
  raw: unknown,
  id: string,
  events: readonly Pick<CalendarEventItem, "id" | "title">[],
  children: readonly Child[],
): ChecklistTaskItem | undefined {
  if (!isFields(raw)) return undefined;
  const title = readText(raw["title"]);
  if (!title) return undefined;

  const dueDate = readDate(raw["dueDate"]);
  const dueTime = readTime(raw["dueTime"]);
  const eventTitle = readText(raw["event"]);
  const eventId = events.find((event) => event.title === eventTitle)?.id;
  return {
    id,
    title,
    category: TASK_CATEGORIES.find((c) => c === raw["category"]) ?? "action",
    completed: false,
    ...(dueDate ? { dueDate } : {}),
    ...(dueDate && dueTime ? { dueTime } : {}),
    ...(eventId ? { eventId } : {}),
    ...readChildId(raw["child"], children),
  };
}

function readContact(raw: unknown, id: string): ContactItem | undefined {
  if (!isFields(raw)) return undefined;
  const phone = readPhone(readText(raw["phone"]) ?? "");
  const name = readText(raw["name"]) ?? (phone && phoneLabel(phone));
  const role = readText(raw["role"]);
  return name ? { id, name, ...(role ? { role } : {}), ...(phone ? { phone } : {}) } : undefined;
}

function readShoppingItem(raw: unknown, id: string): ShoppingItem | undefined {
  if (!isFields(raw)) return undefined;
  const name = readText(raw["name"]);
  if (!name) return undefined;
  const unit = readText(raw["unit"]);
  const price = readAmount(raw["price"]);
  return {
    id,
    name,
    amount: readAmount(raw["amount"]) ?? 1,
    ...(unit ? { unit } : {}),
    department: DEPARTMENTS.find((d) => d === raw["department"]) ?? "other",
    ...(price ? { price } : {}),
    bought: false,
  };
}

const isPresent = <T>(item: T | undefined): item is T => item !== undefined;

/**
 * Raises:
 *   InvalidReplyError: the reply holds no JSON, isn't the shape that was asked
 *     for, or holds items of which none is usable.
 */
export function parseBundle(reply: string, children: readonly Child[] = []): FoundBundle {
  const raw = readJson(reply);
  if (!isFields(raw) || !["events", "tasks", "contacts", "shopping"].some((list) => list in raw)) throw new InvalidReplyError("wrong-shape");

  const rawEvents = readList(raw["events"]);
  const rawTasks = readList(raw["tasks"]);
  const rawContacts = readList(raw["contacts"]);
  const rawShopping = readList(raw["shopping"]);
  const named = rawEvents.map((item, index) => readEvent(item, `e${index + 1}`, children)).filter(isPresent);
  const tasks = rawTasks.map((item, index) => readTask(item, `t${index + 1}`, named, children)).filter(isPresent);
  const contacts = rawContacts.map((item, index) => readContact(item, `c${index + 1}`)).filter(isPresent);
  const shopping = rawShopping.map((item, index) => readShoppingItem(item, `s${index + 1}`)).filter(isPresent);

  const found = named.length + tasks.length + contacts.length + shopping.length;
  const skipped = rawEvents.length + rawTasks.length + rawContacts.length + rawShopping.length - found;
  if (found === 0 && skipped > 0) throw new InvalidReplyError("wrong-shape");

  const title = readText(raw["title"]) ?? named[0]?.title ?? tasks[0]?.title ?? (shopping.length > 0 ? t.bundle.shopping : "");
  return {
    title,
    events: named.filter(isDated),
    undated: named.filter((event) => !isDated(event)),
    tasks,
    contacts,
    shopping,
    skipped,
  };
}
