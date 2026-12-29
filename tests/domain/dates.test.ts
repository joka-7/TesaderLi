import { describe, expect, it } from "vitest";
import { addDays, addHours, dayLabel, daysBetween, isIsoDate, israelInstant, israelNow } from "../../src/domain/dates";

describe("isIsoDate", () => {
  it.each([
    ["2027-01-03", true],
    ["2028-02-29", true],
    ["2027-02-29", false],
    ["2027-13-01", false],
    ["3.1.2027", false],
    ["2027-1-3", false],
  ])("%s → %s", (value, expected) => expect(isIsoDate(value)).toBe(expected));
});

describe("addDays and daysBetween", () => {
  it.each([
    ["2026-12-31", 1, "2027-01-01"],
    ["2027-01-03", -3, "2026-12-31"],
    // The clock changes on 26.3.2027; a day is still a day.
    ["2027-03-25", 2, "2027-03-27"],
  ])("%s %+d days is %s", (from, days, to) => {
    expect(addDays(from, days)).toBe(to);
    expect(daysBetween(from, to)).toBe(days);
  });
});

describe("addHours", () => {
  it("rolls into the next day", () => {
    expect(addHours("2026-12-31", "23:30", 1)).toEqual({ date: "2027-01-01", time: "00:30" });
  });
});

describe("dayLabel", () => {
  it.each([
    ["2026-12-30", "יום רביעי 30.12"],
    ["2027-01-02", "שבת 2.1"],
  ])("%s is %s", (date, label) => expect(dayLabel(date)).toBe(label));
});

describe("israelNow", () => {
  it.each([
    ["2026-12-28T22:30:00Z", { date: "2026-12-29", time: "00:30" }],
    ["2027-07-01T21:15:00Z", { date: "2027-07-02", time: "00:15" }],
  ])("%s", (instant, expected) => expect(israelNow(new Date(instant))).toEqual(expected));
});

describe("israelInstant", () => {
  it.each([
    ["2027-01-03", "00:00", "2027-01-02T22:00:00.000Z"],
    ["2027-07-01", "09:00", "2027-07-01T06:00:00.000Z"],
    ["2027-10-31", "01:30", "2027-10-30T22:30:00.000Z"], // happens twice: the first
    ["2027-03-26", "02:30", "2027-03-26T00:30:00.000Z"], // never happens: 3:30, right after the change
  ])("%s %s", (date, time, instant) => expect(new Date(israelInstant(date, time)).toISOString()).toBe(instant));
});
