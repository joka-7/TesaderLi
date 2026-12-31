import { describe, expect, it } from "vitest";
import { editEvent as editWithDefaults, type EventEdit } from "../../src/domain/editEvent";
import type { CalendarEventItem } from "../../src/domain/models";
import { before, day, event, timed } from "../fixtures";

const defaults = { exam: [day(1, "20:00")], timed: [before(30, "minutes")] };
const editEvent = (e: CalendarEventItem, change: EventEdit) => editWithDefaults(e, change, defaults);

const edit = (change: Partial<EventEdit> = {}): EventEdit => ({
  title: "אימון",
  startDate: "2026-12-30",
  isAllDay: false,
  startTime: "17:30",
  endTime: "",
  location: "",
  notes: "",
  childId: "",
  ...change,
});

describe("editEvent", () => {
  it("takes the new details and drops the emptied ones", () => {
    const before = timed({ location: "אולם", notes: "מים", endTime: "19:00" });
    const after = editEvent(before, edit({ title: " אימון גמר ", startTime: "18:00", notes: "חולצה" }));
    expect(after).toEqual({ ...timed(), title: "אימון גמר", startTime: "18:00", notes: "חולצה" });
  });

  it("keeps the length of an event that moves", () => {
    const after = editEvent(event({ endDate: "2027-01-09" }), edit({ startDate: "2027-01-31", isAllDay: true }));
    expect(after).toMatchObject({ startDate: "2027-01-31", endDate: "2027-02-02", isAllDay: true });
    expect(after).not.toHaveProperty("startTime");
  });

  it.each([
    ["keeps the event's own", timed({ reminders: [before(3, "hours")] }), edit({ startTime: "18:00" }), [before(3, "hours")]],
    ["keeps an emptied list", timed(), edit({ startTime: "18:00" }), []],
    ["keeps day reminders when an hour is added", event({ reminders: [day(2, "08:00")] }), edit(), [day(2, "08:00")]],
    ["starts from the defaults when an hour is added", event(), edit(), defaults.timed],
    ["swaps hours before for the all-day ones when the hour goes", timed({ reminders: [before(3, "hours")] }), edit({ isAllDay: true }), defaults.exam],
    [
      "starts an exam that loses its hour from the exam defaults",
      timed({ category: "exam", reminders: [before(3, "hours")] }),
      edit({ isAllDay: true }),
      defaults.exam,
    ],
  ])("reminders: %s", (_, e, change, expected) => expect(editEvent(e, change).reminders).toEqual(expected));

  it("keeps the title when it was emptied, and the day when only the hour was", () => {
    expect(editEvent(timed({ location: "א" }), edit({ title: "  ", startTime: "", location: "ב" }))).toMatchObject({
      title: "אימון",
      isAllDay: true,
      location: "ב",
    });
  });
});
