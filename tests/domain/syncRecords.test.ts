import { describe, expect, it } from "vitest";
import { EMPTY_DATA, recordChanges } from "../../src/domain/appData";
import { fromRecords, recordsToSend, toRecords } from "../../src/domain/syncRecords";
import { saved, task, timed } from "../fixtures";

const DATA = recordChanges(
  EMPTY_DATA,
  {
    ...EMPTY_DATA,
    bundles: [
      saved("a", {
        events: [timed()],
        tasks: [task()],
        contacts: [{ id: "c1", name: "רונית", phone: "0501234567" }],
        shopping: [{ id: "s1", name: "חלב", amount: 2, department: "dairy", price: 7, bought: true }],
      }),
    ],
    children: [{ id: "n", name: "נועה" }],
    prices: [{ id: "חלב|", price: 7 }],
    settings: { theme: "dark" },
    deleted: { "a/t9": "2026-12-29T07:00:00.000Z" },
  },
  new Date("2026-12-29T08:00:00Z"),
);

describe("sync records", () => {
  it("hold everything, through JSON and back", () => {
    const records = JSON.parse(JSON.stringify(toRecords(DATA)));
    expect(fromRecords(records)).toEqual(DATA);
    expect(new Set(records.map(({ id }: { id: string }) => id)).size).toBe(records.length);
  });

  it("are sent only when Drive holds something else", () => {
    const held = toRecords(DATA);
    expect(recordsToSend(DATA, held)).toEqual([]);
    const next = recordChanges(DATA, { ...DATA, children: [] }, new Date("2026-12-29T09:00:00Z"));
    expect(recordsToSend(next, held)).toEqual([{ id: "child/n", kind: "deleted", deletedAt: "2026-12-29T09:00:00.000Z" }]);
  });

  it("that make no sense are left out", () => {
    expect(fromRecords([{ id: "x" }, { id: "bundle/a", kind: "bundle", item: null }, { id: "a/e1", kind: "events", bundleId: "a" }])).toEqual(
      EMPTY_DATA,
    );
  });
});
