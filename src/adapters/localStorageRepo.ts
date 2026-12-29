import type { Reminder, SavedBundle } from "../domain/models";
import { readReminder } from "../domain/reminders";
import type { ReminderDefaults } from "../domain/ruleEngine";
import type { CalendarConnection, WritableCalendar } from "../ports/calendarAccountPort";
import type { StoragePort } from "../ports/storagePort";

/** The number is the format's version. Bump it only for a change that can't be read back, as `readReminder` does. */
const KEY = "tesaderli.bundles.1";
const REMINDERS_KEY = "tesaderli.reminders.1";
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

function readReminders(value: unknown): readonly Reminder[] {
  return Array.isArray(value) ? value.map(readReminder).filter((r) => r !== undefined) : [];
}

function withReadReminders(bundle: SavedBundle): SavedBundle {
  return { ...bundle, events: bundle.events.map((e) => ({ ...e, reminders: readReminders(e.reminders) })) };
}

function readReminderDefaults(value: unknown): ReminderDefaults | null {
  if (typeof value !== "object" || value === null) return null;
  const { exam, timed } = value as Record<string, unknown>;
  return Array.isArray(exam) && Array.isArray(timed)
    ? { exam: readReminders(exam), timed: readReminders(timed) }
    : null;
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
  function readKey(key: string): unknown {
    try {
      return JSON.parse(storage.getItem(key) ?? "null");
    } catch {
      return null;
    }
  }

  function list(): readonly SavedBundle[] {
    const parsed = readKey(KEY);
    return Array.isArray(parsed) ? parsed.filter(isSavedBundle).map(withReadReminders) : [];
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
    loadReminderDefaults: () => readReminderDefaults(readKey(REMINDERS_KEY)),
    saveReminderDefaults: (defaults) => storage.setItem(REMINDERS_KEY, JSON.stringify(defaults)),
    loadConnection: () => readConnection(readKey(CONNECTION_KEY)),
    saveConnection(connection) {
      if (connection) storage.setItem(CONNECTION_KEY, JSON.stringify(connection));
      else storage.removeItem(CONNECTION_KEY);
    },
  };
}
