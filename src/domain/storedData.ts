/**
 * Reads what was stored here before, or comes from a backup or from Drive. None
 * of it is trusted: what can't be read is left out, and the rest is kept.
 */

import { isLanguage } from "../i18n";
import { EMPTY_DATA, TEXT_SIZES, THEMES, type AppData, type Settings } from "./appData";
import { isIsoDate } from "./dates";
import { LINKED_APPS } from "./linkedApps";
import {
  DEPARTMENTS,
  EVENT_CATEGORIES,
  EVENT_PURPOSES,
  TASK_CATEGORIES,
  type AddedEvent,
  type CalendarEventItem,
  type ChecklistTaskItem,
  type Child,
  type ContactItem,
  type EventChange,
  type EventPurpose,
  type KnownPrice,
  type Reminder,
  type SavedBundle,
  type ShoppingItem,
  type Stamped,
} from "./models";
import { isTime, readReminder } from "./reminders";
import type { ReminderDefaults } from "./ruleEngine";

type Fields = Readonly<Record<string, unknown>>;

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string" && value !== "";
const isAmount = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;
const isDate = (value: unknown): value is string => isText(value) && isIsoDate(value);
const isHour = (value: unknown): value is string => isText(value) && isTime(value);

const isYes = (value: unknown): value is true => value === true;
const isPurpose = (value: unknown): value is EventPurpose => EVENT_PURPOSES.some((p) => p === value);

/** The value under its own name, or nothing at all when it isn't valid. */
function optional<K extends string, T>(raw: Fields, key: K, isValid: (value: unknown) => value is T): { readonly [P in K]?: T } {
  const value = raw[key];
  return isValid(value) ? ({ [key]: value } as { readonly [P in K]: T }) : {};
}

const stampOf = (raw: Fields): Stamped => optional(raw, "updatedAt", isText);

function readAll<T>(value: unknown, read: (raw: Fields) => T | undefined): readonly T[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw: unknown) => {
    const item = isFields(raw) ? read(raw) : undefined;
    return item === undefined ? [] : [item];
  });
}

function readReminders(value: unknown): readonly Reminder[] {
  return Array.isArray(value) ? value.map(readReminder).filter((r) => r !== undefined) : [];
}

export function readReminderDefaults(value: unknown): ReminderDefaults | undefined {
  if (!isFields(value) || !Array.isArray(value["exam"]) || !Array.isArray(value["timed"])) return undefined;
  return { exam: readReminders(value["exam"]), timed: readReminders(value["timed"]) };
}

export function readEvent(raw: Fields): CalendarEventItem | undefined {
  const { id, title, category, startDate, endDate, startTime, isAllDay } = raw;
  if (!isText(id) || !isText(title) || !isDate(startDate)) return undefined;
  const hasHour = isAllDay !== true && isHour(startTime);
  return {
    id,
    title,
    category: EVENT_CATEGORIES.find((c) => c === category) ?? "general",
    ...optional(raw, "purpose", isPurpose),
    startDate,
    endDate: isDate(endDate) && endDate > startDate ? endDate : startDate,
    isAllDay: !hasHour,
    ...(hasHour ? { startTime, ...optional(raw, "endTime", isHour) } : {}),
    ...optional(raw, "location", isText),
    ...optional(raw, "notes", isText),
    ...optional(raw, "childId", isText),
    reminders: readReminders(raw["reminders"]),
    ...stampOf(raw),
  };
}

export function readTask(raw: Fields): ChecklistTaskItem | undefined {
  const { id, title, category, completed } = raw;
  if (!isText(id) || !isText(title)) return undefined;
  const due = optional(raw, "dueDate", isDate);
  return {
    id,
    title,
    category: TASK_CATEGORIES.find((c) => c === category) ?? "action",
    completed: completed === true,
    ...due,
    ...(due.dueDate ? optional(raw, "dueTime", isHour) : {}),
    ...optional(raw, "eventId", isText),
    ...optional(raw, "childId", isText),
    ...stampOf(raw),
  };
}

export function readContact(raw: Fields): ContactItem | undefined {
  const { id, name } = raw;
  if (!isText(id) || !isText(name)) return undefined;
  return { id, name, ...optional(raw, "role", isText), ...optional(raw, "phone", isText), ...stampOf(raw) };
}

export function readShoppingItem(raw: Fields): ShoppingItem | undefined {
  const { id, name, amount, department, bought, isOwnPrice } = raw;
  if (!isText(id) || !isText(name)) return undefined;
  const cost = optional(raw, "price", isAmount);
  return {
    id,
    name,
    amount: isAmount(amount) && amount > 0 ? amount : 1,
    ...optional(raw, "unit", isText),
    department: DEPARTMENTS.find((d) => d === department) ?? "other",
    ...cost,
    ...(cost.price !== undefined && isOwnPrice === true ? { isOwnPrice } : {}),
    bought: bought === true,
    ...stampOf(raw),
  };
}

function readAdded({ eventId, calendarId, content }: Fields): AddedEvent | undefined {
  return isText(eventId) && isText(calendarId) && isText(content) ? { eventId, calendarId, content } : undefined;
}

function readChange({ eventId, savedBundleId, savedEventId, answer }: Fields): EventChange | undefined {
  const known = (["open", "updated", "kept"] as const).find((a) => a === answer);
  if (!isText(eventId) || !isText(savedBundleId) || !isText(savedEventId) || !known) return undefined;
  return { eventId, savedBundleId, savedEventId, answer: known };
}

export function readBundle(raw: Fields): SavedBundle | undefined {
  const { id, createdAt, title, skipped } = raw;
  if (!isText(id) || !isText(createdAt) || Number.isNaN(Date.parse(createdAt)) || typeof title !== "string") return undefined;
  const added = readAll(raw["added"], readAdded);
  const changes = readAll(raw["changes"], readChange);
  return {
    id,
    createdAt,
    title,
    events: readAll(raw["events"], readEvent),
    tasks: readAll(raw["tasks"], readTask),
    contacts: readAll(raw["contacts"], readContact),
    shopping: readAll(raw["shopping"], readShoppingItem),
    skipped: isAmount(skipped) ? skipped : 0,
    ...(added.length > 0 ? { added } : {}),
    ...(changes.length > 0 ? { changes } : {}),
    ...stampOf(raw),
  };
}

export function readChild(raw: Fields): Child | undefined {
  const { id, name } = raw;
  return isText(id) && isText(name) ? { id, name, ...stampOf(raw) } : undefined;
}

export function readPrice(raw: Fields): KnownPrice | undefined {
  const { id, price } = raw;
  return isText(id) && isAmount(price) ? { id, price, ...stampOf(raw) } : undefined;
}

export function readSettings(value: unknown): Settings {
  if (!isFields(value)) return {};
  const reminders = readReminderDefaults(value["reminders"]);
  const theme = THEMES.find((t) => t === value["theme"]);
  const textSize = TEXT_SIZES.find((size) => size === value["textSize"]);
  const hidden = value["hiddenApps"];
  const hiddenApps = Array.isArray(hidden) ? LINKED_APPS.filter((app) => hidden.includes(app)) : [];
  return {
    ...(reminders ? { reminders } : {}),
    ...(theme ? { theme } : {}),
    ...(textSize ? { textSize } : {}),
    ...optional(value, "language", isLanguage),
    ...optional(value, "translateItems", isYes),
    ...(hiddenApps.length > 0 ? { hiddenApps } : {}),
    ...optional(value, "ownCalendarId", isText),
    ...stampOf(value),
  };
}

/** `undefined` when this isn't the app's data at all. */
export function readAppData(value: unknown): AppData | undefined {
  if (!isFields(value) || typeof value["version"] !== "number" || !Array.isArray(value["bundles"])) return undefined;
  const { deleted } = value;
  return {
    ...EMPTY_DATA,
    bundles: readAll(value["bundles"], readBundle),
    children: readAll(value["children"], readChild),
    prices: readAll(value["prices"], readPrice),
    settings: readSettings(value["settings"]),
    deleted: isFields(deleted)
      ? Object.fromEntries(Object.entries(deleted).filter((entry): entry is [string, string] => isText(entry[1])))
      : {},
  };
}

/** The first version kept the messages, and the reminder defaults, each under a key of its own. */
export function readFirstVersion(bundles: unknown, reminders: unknown): AppData {
  const defaults = readReminderDefaults(reminders);
  return { ...EMPTY_DATA, bundles: readAll(bundles, readBundle), settings: defaults ? { reminders: defaults } : {} };
}
