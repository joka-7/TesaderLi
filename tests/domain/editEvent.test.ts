import { describe, expect, it } from "vitest";
import { editEvent, type EventEdit } from "../../src/domain/editEvent";
import { event, timed } from "../fixtures";

const edit = (change: Partial<EventEdit> = {}): EventEdit => ({
  title: "אימון",
  startDate: "2026-12-30",
  isAllDay: false,
  startTime: "17:30",
  endTime: "",
  location: "",
  notes: "",
  ...change,
});

describe("editEvent", () => {
  it("takes the new details and drops the emptied ones", () => {
    const before = timed({ location: "אולם", notes: "מים", endTime: "19:00" });
    const after = editEvent(before, edit({ title: " אימון גמר ", startTime: "18:00", notes: "חולצה" }));
    expect(after).toEqual({ ...timed(), title: "אימון גמר", startTime: "18:00", notes: "חולצה", reminders: ["-PT2H"] });
  });

  it("keeps the length of an event that moves", () => {
    const after = editEvent(event({ endDate: "2027-01-09" }), edit({ startDate: "2027-01-31", isAllDay: true }));
    expect(after).toMatchObject({ startDate: "2027-01-31", endDate: "2027-02-02", isAllDay: true });
    expect(after).not.toHaveProperty("startTime");
  });

  it("sets the reminders that fit an event which now has an hour", () => {
    expect(editEvent(event({ category: "school_event" }), edit({ endTime: "20:00" }))).toMatchObject({
      isAllDay: false,
      endTime: "20:00",
      reminders: ["-PT2H"],
    });
  });

  it("keeps the title when it was emptied, and the day when only the hour was", () => {
    expect(editEvent(timed({ location: "א" }), edit({ title: "  ", startTime: "", location: "ב" }))).toMatchObject({
      title: "אימון",
      isAllDay: true,
      location: "ב",
    });
  });
});
