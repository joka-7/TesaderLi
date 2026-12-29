import { describe, expect, it } from "vitest";
import { EMPTY_DATA, mergeData, recordChanges, restoreData, type AppData } from "../../src/domain/appData";
import { latestChange } from "../../src/domain/changeTimes";
import type { SavedBundle } from "../../src/domain/models";
import { saved, task, timed } from "../fixtures";

const at = (minute: number): Date => new Date(Date.UTC(2026, 11, 29, 8, minute));
const stamp = (minute: number): string => at(minute).toISOString();

const START: AppData = recordChanges(
  EMPTY_DATA,
  {
    ...EMPTY_DATA,
    bundles: [saved("a", { events: [timed()], tasks: [task(), task({ id: "t2", title: "כובע" })] })],
    children: [{ id: "n", name: "נועה" }],
  },
  at(0),
);

function edit(data: AppData, minute: number, change: (bundle: SavedBundle) => SavedBundle): AppData {
  return recordChanges(data, { ...data, bundles: data.bundles.map(change) }, at(minute));
}
const tick = (id: string) => (bundle: SavedBundle) => ({
  ...bundle,
  tasks: bundle.tasks.map((t) => (t.id === id ? { ...t, completed: true } : t)),
});
const drop = (id: string) => (bundle: SavedBundle) => ({ ...bundle, tasks: bundle.tasks.filter((t) => t.id !== id) });

describe("recordChanges", () => {
  it("stamps only the item that changed", () => {
    const next = edit(START, 5, tick("t1"));
    expect(next.bundles[0]?.tasks.map(({ updatedAt }) => updatedAt)).toEqual([stamp(5), stamp(0)]);
    expect(next.bundles[0]?.updatedAt).toBe(stamp(0));
    expect(latestChange(next)).toBe(stamp(5));
  });

  it("changes no time when nothing changed", () => {
    expect(recordChanges(START, START, at(5))).toBe(START);
    expect(latestChange(edit(START, 5, (bundle) => ({ ...bundle })))).toBe(stamp(0));
  });

  it("notes what was removed", () => {
    expect(edit(START, 5, drop("t2")).deleted).toEqual({ "a/t2": stamp(5) });
    expect(recordChanges(START, { ...START, children: [] }, at(6)).deleted).toEqual({ "child/n": stamp(6) });
  });
});

describe("mergeData", () => {
  it("keeps the changes of both sides, whichever comes first", () => {
    const phone = edit(START, 5, tick("t1"));
    const laptop = edit(START, 6, tick("t2"));
    for (const merged of [mergeData(phone, laptop), mergeData(laptop, phone)]) {
      expect(merged.bundles[0]?.tasks.map(({ completed }) => completed)).toEqual([true, true]);
    }
  });

  it("goes by the later change of one item", () => {
    const early = recordChanges(START, { ...START, settings: { theme: "dark" } }, at(5));
    const late = recordChanges(START, { ...START, settings: { theme: "light" } }, at(6));
    expect(mergeData(early, late).settings.theme).toBe("light");
    expect(mergeData(late, early).settings.theme).toBe("light");
  });

  it("does not bring back what was removed, unless it was changed later", () => {
    const removed = edit(START, 5, drop("t2"));
    expect(mergeData(removed, START).bundles[0]?.tasks).toHaveLength(1);
    expect(mergeData(START, removed).bundles[0]?.tasks).toHaveLength(1);
    const changedLater = mergeData(removed, edit(START, 6, tick("t2")));
    expect(changedLater.bundles[0]?.tasks).toHaveLength(2);
    expect(changedLater.deleted).toEqual({});
  });

  it("puts the messages of both together, newest first", () => {
    const other = { ...EMPTY_DATA, bundles: [saved("b", { createdAt: "2026-12-29T00:00:00.000Z" })] };
    expect(mergeData(START, other).bundles.map(({ id }) => id)).toEqual(["b", "a"]);
  });

  it("is settled after one round", () => {
    const merged = mergeData(edit(START, 5, tick("t1")), edit(START, 6, drop("t2")));
    expect(mergeData(merged, merged)).toEqual(merged);
  });
});

describe("restoreData", () => {
  it("brings back what was removed since the backup, and keeps what is newer here", () => {
    const now = edit(edit(START, 5, tick("t1")), 6, drop("t2"));
    const restored = restoreData(now, START, at(9));
    expect(restored.bundles[0]?.tasks.map(({ id, completed }) => [id, completed])).toEqual([["t1", true], ["t2", false]]);
    // Another device that saw the removal takes the restored one as newer.
    expect(mergeData(now, restored).bundles[0]?.tasks).toHaveLength(2);
  });
});
