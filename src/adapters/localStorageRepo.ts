import type { SavedBundle } from "../domain/models";
import type { CalendarConnection, WritableCalendar } from "../ports/calendarAccountPort";
import type { StoragePort } from "../ports/storagePort";

/** The number is the format's version: bump it when `SavedBundle` changes shape. */
const KEY = "tesaderli.bundles.1";
const CONNECTION_KEY = "tesaderli.calendar.1";
const MAX_BUNDLES = 50;

function isSavedBundle(value: unknown): value is SavedBundle {
  if (typeof value !== "object" || value === null) return false;
  const { id, createdAt, title, events, tasks } = value as Record<string, unknown>;
  return (
    typeof id === "string" &&
    typeof createdAt === "string" &&
    typeof title === "string" &&
    Array.isArray(events) &&
    Array.isArray(tasks)
  );
}

function isCalendar(value: unknown): value is WritableCalendar {
  if (typeof value !== "object" || value === null) return false;
  const { id, name, isPrimary } = value as Record<string, unknown>;
  return typeof id === "string" && typeof name === "string" && typeof isPrimary === "boolean";
}

function readConnection(value: unknown): CalendarConnection | null {
  if (typeof value !== "object" || value === null) return null;
  const { calendars, lastCalendarId } = value as Record<string, unknown>;
  if (!Array.isArray(calendars) || !calendars.every(isCalendar)) return null;
  const last = calendars.find((calendar) => calendar.id === lastCalendarId) ?? calendars[0];
  return last ? { calendars, lastCalendarId: last.id } : null;
}

/** Bundles in this browser only. Entries that can't be read are left out, not fatal. */
export function localStorageRepo(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> = localStorage,
): StoragePort {
  function list(): readonly SavedBundle[] {
    try {
      const parsed: unknown = JSON.parse(storage.getItem(KEY) ?? "[]");
      return Array.isArray(parsed) ? parsed.filter(isSavedBundle) : [];
    } catch {
      return [];
    }
  }

  return {
    list,
    save(bundle) {
      const saved = list();
      const next = saved.some((b) => b.id === bundle.id)
        ? saved.map((b) => (b.id === bundle.id ? bundle : b))
        : [bundle, ...saved].slice(0, MAX_BUNDLES);
      storage.setItem(KEY, JSON.stringify(next));
    },
    loadConnection() {
      try {
        return readConnection(JSON.parse(storage.getItem(CONNECTION_KEY) ?? "null"));
      } catch {
        return null;
      }
    },
    saveConnection(connection) {
      if (connection) storage.setItem(CONNECTION_KEY, JSON.stringify(connection));
      else storage.removeItem(CONNECTION_KEY);
    },
  };
}
