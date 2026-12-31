import { describe, expect, it } from "vitest";
import type { Reminder } from "../../src/domain/models";
import { minutesBeforeStart, readReminder, upcomingReminders } from "../../src/domain/reminders";
import { before, day, event, timed } from "../fixtures";

const HOUR = 60;
const on = (startDate: string) => event({ startDate, endDate: startDate });
const at = (startDate: string, startTime: string) => timed({ startDate, endDate: startDate, startTime });

describe("minutesBeforeStart", () => {
  it.each([
    ["3 days before at 9:00", day(3, "09:00"), 63 * HOUR],
    ["the evening before", day(1, "21:00"), 3 * HOUR],
    ["on the day itself, after an all-day event has begun", day(0, "09:00"), -9 * HOUR],
  ])("all-day event: %s", (_, reminder, minutes) => {
    expect(minutesBeforeStart(on("2027-01-03"), reminder)).toBe(minutes);
  });

  it.each([
    [before(45, "minutes"), 45],
    [before(2, "hours"), 2 * HOUR],
    [before(1, "days"), 24 * HOUR],
    [day(1, "21:00"), 20.5 * HOUR],
    [day(0, "09:00"), 8.5 * HOUR],
  ])("event at 17:30: %o", (reminder, minutes) => {
    expect(minutesBeforeStart(at("2026-12-30", "17:30"), reminder)).toBe(minutes);
  });

  // Israel's clock goes forward on Friday 26.3.2027 at 2:00, and back on Sunday 31.10.2027 at 2:00.
  it.each([
    ["forward, all-day", on("2027-03-28"), day(3, "09:00"), 62 * HOUR],
    ["back, all-day", on("2027-11-01"), day(3, "09:00"), 64 * HOUR],
    ["forward, a day before 17:30", at("2027-03-26", "17:30"), before(1, "days"), 23 * HOUR],
    ["forward, hours stay hours", at("2027-03-26", "04:00"), before(3, "hours"), 3 * HOUR],
  ])("keeps the hour when the clock goes %s", (_, e, reminder, minutes) => {
    expect(minutesBeforeStart(e, reminder)).toBe(minutes);
  });
});

describe("upcomingReminders", () => {
  const exam = event({
    startDate: "2027-01-03",
    reminders: [day(1, "21:00"), day(3, "09:00"), day(1, "21:00")],
  });

  it.each([
    ["2026-12-31T06:59:00Z", [day(3, "09:00"), day(1, "21:00")]],
    ["2026-12-31T07:00:00Z", [day(1, "21:00")]],
    ["2027-01-02T19:00:00Z", []],
  ])("at %s: what is ahead, earliest first and once", (now, expected) => {
    expect(upcomingReminders(exam, new Date(now))).toEqual(expected);
  });

  it("counts two ways of saying one moment as one", () => {
    const e = { ...at("2026-12-30", "17:30"), reminders: [before(1, "days"), before(24, "hours"), day(1, "17:30")] };
    expect(upcomingReminders(e, new Date("2026-12-01T00:00:00Z"))).toEqual([before(1, "days")]);
  });
});

describe("readReminder", () => {
  it.each<Reminder>([day(0, "09:00"), day(28, "23:59"), before(1, "minutes"), before(28, "days")])("keeps %o", (reminder) => {
    expect(readReminder(JSON.parse(JSON.stringify(reminder)))).toEqual(reminder);
  });

  it.each([
    ["-P3D", day(3, "09:00")],
    ["-P1D", day(1, "21:00")],
    ["-PT2H", before(2, "hours")],
  ])("reads the first version's %s", (old, expected) => expect(readReminder(old)).toEqual(expected));

  it.each([
    "tomorrow",
    7,
    null,
    { kind: "day", daysBefore: 29, time: "09:00" },
    { kind: "day", daysBefore: 1.5, time: "09:00" },
    { kind: "day", daysBefore: 1, time: "25:00" },
    { kind: "before", amount: -1, unit: "hours" },
    { kind: "before", amount: 700, unit: "hours" },
    { kind: "before", amount: 1, unit: "weeks" },
  ])("refuses %o", (value) => expect(readReminder(value)).toBeUndefined());
});
