import { describe, expect, it } from "vitest";
import { EMPTY_DATA, mergeData, recordChanges, restoreData, type AppData } from "../../src/domain/appData";
import type { SavedBundle } from "../../src/domain/models";
import { fromRecords, toRecords } from "../../src/domain/syncRecords";
import { trimBundles } from "../../src/domain/trim";
import { overdueTasks } from "../../src/domain/upcoming";

const bundle = (id: string, over: Partial<SavedBundle> = {}): SavedBundle => ({
  id,
  createdAt: "2027-01-01T00:00:00.000Z",
  title: id,
  events: [],
  tasks: [],
  contacts: [],
  shopping: [],
  skipped: 0,
  ...over,
});
const task = (id: string, dueDate: string, completed = false) =>
  ({ id, title: id, category: "action", dueDate, completed }) as const;
const at = (day: number) => new Date(Date.UTC(2027, 0, day));
const saved = (bundles: SavedBundle[]): AppData => recordChanges(EMPTY_DATA, { ...EMPTY_DATA, bundles }, at(1));
const without = (data: AppData, id: string, day: number): AppData =>
  recordChanges(data, { ...data, bundles: data.bundles.filter((b) => b.id !== id) }, at(day));

describe("removing a whole message", () => {
  const both = saved([bundle("a", { tasks: [task("t", "2027-02-01")] }), bundle("b")]);

  it("isn't undone by an older copy, or by a later tick on another device", () => {
    const removed = without(both, "a", 2);
    const ticked = recordChanges(
      both,
      { ...both, bundles: both.bundles.map((b) => ({ ...b, tasks: b.tasks.map((t) => ({ ...t, completed: true })) })) },
      at(3),
    );
    for (const other of [both, ticked]) {
      expect(mergeData(removed, other).bundles.map(({ id }) => id)).toEqual(["b"]);
      expect(mergeData(other, removed).bundles.map(({ id }) => id)).toEqual(["b"]);
    }
  });

  it("travels through the synced records", () => {
    const removed = fromRecords(toRecords(without(both, "a", 2)));
    expect(mergeData(both, removed).bundles.map(({ id }) => id)).toEqual(["b"]);
  });

  it("is undone by restoring a backup, on the other device too", () => {
    const removed = without(both, "a", 2);
    const restored = restoreData(removed, both, at(3));
    expect(restored.bundles.map(({ id }) => id).sort()).toEqual(["a", "b"]);
    expect(mergeData(removed, restored).bundles).toHaveLength(2);
  });
});

describe("keeping at most so many messages", () => {
  const old = bundle("old-open", { tasks: [task("t", "2027-01-05")] });
  const done = bundle("done", { tasks: [task("t", "2027-01-05", true)] });
  const list = [bundle("new"), done, old];

  it("lets the oldest finished one go first", () => {
    expect(trimBundles(list, 2, "2027-03-01").map(({ id }) => id)).toEqual(["new", "old-open"]);
  });

  it("never keeps more than the limit", () => {
    expect(trimBundles([old, old, old], 2, "2027-03-01")).toHaveLength(2);
  });
});

describe("overdue tasks", () => {
  it("are the unticked ones from before today, once each, longest overdue first", () => {
    const bundles = [
      bundle("a", { tasks: [task("late", "2027-01-03"), task("today", "2027-01-10"), task("done", "2027-01-02", true)] }),
      bundle("b", { tasks: [task("late", "2027-01-03"), task("later", "2027-01-01")] }),
    ];
    expect(overdueTasks(bundles, "2027-01-10").map(({ task }) => task.id)).toEqual(["later", "late"]);
  });
});
