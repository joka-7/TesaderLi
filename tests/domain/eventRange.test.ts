import { describe, expect, it } from "vitest";
import { rangeOf } from "../../src/domain/eventRange";
import { event, timed } from "../fixtures";

describe("rangeOf", () => {
  it("ends an all-day event on the day after its last", () => {
    expect(rangeOf(event({ endDate: "2027-01-09" }))).toEqual({
      kind: "all-day",
      startDate: "2027-01-07",
      endDate: "2027-01-10",
    });
  });

  it.each([
    ["one hour when no end is known", {}, "2026-12-30", "18:30"],
    ["the stated end", { endTime: "19:00" }, "2026-12-30", "19:00"],
    ["the next day when it ends after midnight", { endTime: "01:00" }, "2026-12-31", "01:00"],
    ["the last day of a longer event", { endTime: "12:00", endDate: "2027-01-01" }, "2027-01-01", "12:00"],
  ])("ends a timed event at %s", (_, change, date, time) => {
    expect(rangeOf(timed(change))).toMatchObject({ kind: "timed", end: { date, time } });
  });
});
