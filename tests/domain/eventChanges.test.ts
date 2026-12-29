import { describe, expect, it } from "vitest";
import { differences, findChanges, keepBoth, placeUndated, takeChange } from "../../src/domain/eventChanges";
import type { EventChange, SavedBundle } from "../../src/domain/models";
import { bundle, day, event, saved, task, timed } from "../fixtures";

const TODAY = "2026-12-29";
const practice = timed({ startTime: "16:30", reminders: [day(1, "20:00")], childId: "i" });
const OLD = saved("old", { events: [practice] });

describe("differences", () => {
  it("lists the day, the hour and the place", () => {
    const after = timed({ startDate: "2026-12-31", endDate: "2026-12-31", location: "אולם" });
    expect(differences(practice, after)).toEqual([
      { what: "date", before: "יום רביעי 30.12", after: "יום חמישי 31.12" },
      { what: "time", before: "16:30", after: "17:30" },
      { what: "place", before: "", after: "אולם" },
    ]);
  });

  it("ignores what the new message doesn't say", () => {
    const { startTime: _, ...noHour } = practice;
    expect(differences({ ...practice, location: "אולם" }, { ...noHour, isAllDay: true })).toEqual([]);
  });
});

describe("placeUndated", () => {
  const undated = { id: "e1", title: "אימון", category: "training", isAllDay: false, startTime: "17:30", reminders: [] } as const;

  it("takes the day of the next saved event of that name", () => {
    const later = saved("x", { events: [timed({ startDate: "2027-01-06", endDate: "2027-01-06" })] });
    const past = saved("y", { events: [timed({ startDate: "2026-12-23", endDate: "2026-12-23" })] });
    const placed = placeUndated({ ...bundle(), undated: [undated] }, [later, past, OLD], TODAY);
    expect(placed).toMatchObject({ skipped: 0, events: [{ startDate: "2026-12-30", startTime: "17:30" }] });
  });

  it("counts it as left out when nothing fits, and unties its tasks", () => {
    const placed = placeUndated({ ...bundle({ tasks: [task({ eventId: "e1" })] }), undated: [undated] }, [], TODAY);
    expect(placed).toMatchObject({ skipped: 1, events: [] });
    expect(placed.tasks[0]).not.toHaveProperty("eventId");
  });
});

describe("findChanges", () => {
  const found = (...events: Parameters<typeof findChanges>[0]) => findChanges(events, [OLD], TODAY);

  it("points at the saved event", () => {
    expect(found(timed({ id: "e7" }))).toEqual([
      { eventId: "e7", savedBundleId: "old", savedEventId: "e1", answer: "open" },
    ]);
  });

  it("recognises a longer name of the same kind of event", () => {
    expect(found(timed({ title: "אימון כדורסל" }))).toHaveLength(1);
    expect(found(event({ title: "אימון הורים", startDate: "2026-12-30", endDate: "2026-12-30" }))).toHaveLength(0);
  });

  it.each([
    ["the same event again", [timed({ startTime: "16:30" })]],
    ["another child's", [timed({ childId: "n" })]],
    ["a series", [timed({ id: "e1" }), timed({ id: "e2", startDate: "2027-01-06", endDate: "2027-01-06" })]],
    ["something else", [timed({ title: "חוג ציור" })]],
  ])("says nothing about %s", (_, events) => {
    expect(found(...events)).toEqual([]);
  });

  it("does not look at what is over", () => {
    expect(findChanges([timed()], [OLD], "2026-12-31")).toEqual([]);
  });
});

describe("the answer", () => {
  const change: EventChange = { eventId: "e1", savedBundleId: "old", savedEventId: "e1", answer: "open" };
  const NEW: SavedBundle = saved("new", {
    events: [timed({ location: "אולם" })],
    tasks: [task({ eventId: "e1" })],
    changes: [change],
  });

  it("updating moves the change into the saved event and leaves one", () => {
    const [now, old] = takeChange([NEW, OLD], "new", change);
    expect(old?.events).toEqual([{ ...practice, startTime: "17:30", location: "אולם" }]);
    expect(now?.events).toEqual([]);
    expect(now?.tasks).toEqual([task({ dueDate: "2026-12-30" })]);
    expect(now?.changes).toEqual([{ ...change, answer: "updated" }]);
  });

  it("drops an end that belonged to the old hour", () => {
    const long = saved("old", { events: [{ ...practice, endTime: "17:15" }] });
    expect(takeChange([NEW, long], "new", change)[1]?.events[0]).not.toHaveProperty("endTime");
  });

  it("keeping both changes no event", () => {
    const [now, old] = keepBoth([NEW, OLD], "new", "e1");
    expect([now?.events, old]).toEqual([NEW.events, OLD]);
    expect(now?.changes?.[0]?.answer).toBe("kept");
  });
});
