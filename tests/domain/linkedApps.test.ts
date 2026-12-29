import { describe, expect, it } from "vitest";
import { editEvent } from "../../src/domain/editEvent";
import { appForEvent, isTrip } from "../../src/domain/linkedApps";
import { parseBundle } from "../../src/domain/parseBundle";
import { DEFAULT_RULES } from "../../src/domain/ruleEngine";
import { readEvent, readSettings } from "../../src/domain/storedData";
import { bundle, event, timed } from "../fixtures";

describe("which app fits an event", () => {
  it("offers one only where it is of use", () => {
    expect(appForEvent(event({ category: "exam" }))).toBe("stepbylearn");
    expect(appForEvent(timed({ purpose: "study" }))).toBe("azkavanu");
    expect(appForEvent(event({ purpose: "study" }))).toBeUndefined(); // no hour
    expect(appForEvent(timed())).toBeUndefined();
    expect([isTrip(bundle({ events: [timed(), event({ purpose: "trip" })] })), isTrip(bundle({ events: [event()] }))]).toEqual([true, false]);
  });

  it("reads the mark from the AI and from storage, and keeps it through an edit", () => {
    const reply = (purpose: unknown) =>
      parseBundle(JSON.stringify({ events: [{ title: "שיעור", startDate: "2027-01-07", purpose }] })).events[0]?.purpose;
    expect(["study", "trip", "party", null].map(reply)).toEqual(["study", "trip", undefined, undefined]);

    const stored = (purpose: string) => readEvent({ ...event(), purpose })?.purpose;
    expect(["trip", "party"].map(stored)).toEqual(["trip", undefined]);

    const edit = { title: "חברותא", startDate: "2027-01-07", isAllDay: true, startTime: "", endTime: "", location: "", notes: "", childId: "" };
    expect(editEvent(event({ purpose: "study" }), edit, DEFAULT_RULES.reminders).purpose).toBe("study");
  });

  it("remembers which apps are switched off, and only known ones", () => {
    expect(readSettings({ hiddenApps: ["kandone", "other", 3], ownCalendarId: "own" })).toEqual({ hiddenApps: ["kandone"], ownCalendarId: "own" });
    expect(readSettings({ hiddenApps: "kandone", ownCalendarId: 3 })).toEqual({});
  });
});
