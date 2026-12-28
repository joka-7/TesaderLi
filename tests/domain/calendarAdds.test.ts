import { describe, expect, it } from "vitest";
import { addStateOf, markAdded } from "../../src/domain/calendarAdds";
import type { SavedBundle } from "../../src/domain/models";
import { bundle, NOW, timed } from "../fixtures";

const event = timed();
const saved: SavedBundle = { ...bundle({ events: [event] }), id: "b", createdAt: NOW.toISOString() };

describe("addStateOf", () => {
  const added = markAdded(saved, event, "family");

  it("knows each calendar separately", () => {
    expect(addStateOf(saved, event, "family")).toBe("new");
    expect(addStateOf(added, event, "family")).toBe("added");
    expect(addStateOf(added, event, "work")).toBe("new");
  });

  it.each([{ title: "גמר" }, { startTime: "18:00" }, { location: "אולם" }, { notes: "מים" }, { endDate: "2026-12-31" }])(
    "sees an edit of %o",
    (edit) => expect(addStateOf(added, { ...event, ...edit }, "family")).toBe("changed"),
  );
});

describe("markAdded", () => {
  it("keeps one record per calendar, of the latest content", () => {
    const edited = { ...event, title: "גמר" };
    const twice = markAdded(markAdded(markAdded(saved, event, "family"), event, "work"), edited, "family");
    expect(twice.added).toHaveLength(2);
    expect(addStateOf(twice, edited, "family")).toBe("added");
    expect(addStateOf(twice, event, "work")).toBe("added");
  });
});
