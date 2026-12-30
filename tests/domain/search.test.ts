import { describe, expect, it } from "vitest";
import { EMPTY_DATA, mergeData, recordChanges } from "../../src/domain/appData";
import type { SavedBundle } from "../../src/domain/models";
import { putBack } from "../../src/domain/putBack";
import { searchBundles } from "../../src/domain/search";
import { undatedTasks } from "../../src/domain/upcoming";

const task = (id: string, over = {}) => ({ id, title: id, category: "action", completed: false, ...over }) as const;
const bundle: SavedBundle = {
  id: "b",
  createdAt: "2027-01-01T00:00:00.000Z",
  title: "מהכיתה",
  events: [],
  tasks: [task("first"), task("dated", { dueDate: "2027-02-01" }), task("done", { completed: true })],
  contacts: [{ id: "c", name: "רותי", role: "מחנכת" }],
  shopping: [{ id: "s", name: "Milk", amount: 1, department: "dairy", bought: false }],
  skipped: 0,
};

describe("searching", () => {
  it("finds a message by all the words, wherever they are", () => {
    expect(searchBundles([bundle], "milk רותי")).toHaveLength(1);
    expect(searchBundles([bundle], "milk חשבון")).toHaveLength(0);
    expect(searchBundles([bundle], "  ")).toHaveLength(1);
  });
});

describe("undated tasks", () => {
  it("are the open ones with no day", () => {
    expect(undatedTasks([bundle]).map(({ task }) => task.id)).toEqual(["first"]);
  });
});

describe("putting back", () => {
  const data = recordChanges(EMPTY_DATA, { ...EMPTY_DATA, bundles: [bundle] }, new Date("2027-01-02"));
  const [before] = data.bundles;

  it("returns a removed item to its place, and it survives a sync with the removal", () => {
    const removed = recordChanges(
      data,
      { ...data, bundles: data.bundles.map((b) => ({ ...b, tasks: b.tasks.slice(1) })) },
      new Date("2027-01-03"),
    );
    const back = recordChanges(removed, putBack(removed, before!), new Date("2027-01-04"));
    expect(back.bundles[0]?.tasks.map(({ id }) => id)).toEqual(["first", "dated", "done"]);
    expect(mergeData(removed, back).bundles[0]?.tasks).toHaveLength(3);
  });

  it("returns a whole message", () => {
    const removed = recordChanges(data, { ...data, bundles: [] }, new Date("2027-01-03"));
    const back = recordChanges(removed, putBack(removed, before!), new Date("2027-01-04"));
    expect(mergeData(removed, back).bundles[0]?.tasks).toHaveLength(3);
  });
});
