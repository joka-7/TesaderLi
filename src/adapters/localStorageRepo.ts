import type { SavedBundle } from "../domain/models";
import type { StoragePort } from "../ports/storagePort";

/** The number is the format's version: bump it when `SavedBundle` changes shape. */
const KEY = "tesaderli.bundles.1";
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

/** Bundles in this browser only. Entries that can't be read are left out, not fatal. */
export function localStorageRepo(storage: Pick<Storage, "getItem" | "setItem"> = localStorage): StoragePort {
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
  };
}
