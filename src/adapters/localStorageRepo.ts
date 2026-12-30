import { mergeData, type AppData } from "../domain/appData";
import { israelNow } from "../domain/dates";
import { readProgress } from "../domain/guide";
import type { SavedBundle } from "../domain/models";
import { readAppData, readFirstVersion } from "../domain/storedData";
import { trimBundles } from "../domain/trim";
import type { CalendarConnection, WritableCalendar } from "../ports/calendarAccountPort";
import type { StoragePort } from "../ports/storagePort";

const KEY = "tesaderli.data";
const CONNECTION_KEY = "tesaderli.calendar.1";
/** Beside the data and not in it: a backup or another device has no use for it. */
const GUIDE_KEY = "tesaderli.guide";
/** Where the first version of the app kept things. Read, and removed once they are stored in the new place. */
const FIRST_BUNDLES_KEY = "tesaderli.bundles.1";
const FIRST_REMINDERS_KEY = "tesaderli.reminders.1";
/** Browsers give a site about 5 MB; this many take well under one. */
const MAX_BUNDLES = 200;

function isCalendar(value: unknown): value is WritableCalendar {
  if (typeof value !== "object" || value === null) return false;
  const { id, name, isPrimary } = value as Record<string, unknown>;
  return typeof id === "string" && typeof name === "string" && typeof isPrimary === "boolean";
}

function readConnection(value: unknown): CalendarConnection | null {
  if (typeof value !== "object" || value === null) return null;
  const { access, calendars, lastCalendarId } = value as Record<string, unknown>;
  if (!Array.isArray(calendars) || !calendars.every(isCalendar)) return null;
  const last = calendars.find((calendar) => calendar.id === lastCalendarId) ?? calendars[0];
  return last ? { access: access === "own" ? "own" : "all", calendars, lastCalendarId: last.id } : null;
}

/** What wasn't opened since the version that kept it had no times to compare, so what is already here wins. */
function withFirstVersion(data: AppData | undefined, first: AppData): AppData {
  if (!data) return first;
  const isNew = ({ id }: SavedBundle): boolean => !data.bundles.some((bundle) => bundle.id === id);
  return mergeData({ ...first, bundles: first.bundles.filter(isNew) }, data);
}

/** Everything in this browser only. Entries that can't be read are left out, not fatal. */
export function localStorageRepo(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem" | "clear"> = localStorage,
): StoragePort {
  function readKey(key: string): unknown {
    try {
      return JSON.parse(storage.getItem(key) ?? "null");
    } catch {
      return null;
    }
  }

  function load(): AppData {
    return withFirstVersion(
      readAppData(readKey(KEY)),
      readFirstVersion(readKey(FIRST_BUNDLES_KEY), readKey(FIRST_REMINDERS_KEY)),
    );
  }

  return {
    load,
    save(data) {
      const merged = mergeData(load(), data);
      const kept = { ...merged, bundles: trimBundles(merged.bundles, MAX_BUNDLES, israelNow(new Date()).date) };
      storage.setItem(KEY, JSON.stringify(kept));
      storage.removeItem(FIRST_BUNDLES_KEY);
      storage.removeItem(FIRST_REMINDERS_KEY);
      return kept;
    },
    loadConnection: () => readConnection(readKey(CONNECTION_KEY)),
    saveConnection(connection) {
      if (connection) storage.setItem(CONNECTION_KEY, JSON.stringify(connection));
      else storage.removeItem(CONNECTION_KEY);
    },
    loadGuide: () => readProgress(readKey(GUIDE_KEY)),
    saveGuide: (progress) => storage.setItem(GUIDE_KEY, JSON.stringify(progress)),
    clear: () => storage.clear(),
  };
}
