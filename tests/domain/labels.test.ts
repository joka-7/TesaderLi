import { describe, expect, it } from "vitest";
import { bundleCaption, daysBeforeLabel, eventWhen, tasksLeftLabel } from "../../src/domain/labels";
import type { SavedBundle } from "../../src/domain/models";
import { bundle, event, NOW, task, timed } from "../fixtures";

const saved = (extra: Partial<SavedBundle>): SavedBundle => ({
  ...bundle(),
  id: "b",
  createdAt: NOW.toISOString(),
  ...extra,
});

describe("eventWhen", () => {
  it.each([
    [timed(), "יום רביעי 30.12, 17:30"],
    [timed({ endTime: "19:00" }), "יום רביעי 30.12, 17:30 עד 19:00"],
    [event(), "יום חמישי 7.1, כל היום"],
    [event({ endDate: "2027-01-09" }), "יום חמישי 7.1 עד שבת 9.1, כל היום"],
  ])("%#", (e, label) => expect(eventWhen(e)).toBe(label));
});

describe("daysBeforeLabel", () => {
  it.each([[1, "יום לפני"], [3, "3 ימים לפני"]])("%i", (days, label) => expect(daysBeforeLabel(days)).toBe(label));
});

describe("bundleCaption", () => {
  it.each([
    [saved({ events: [event()] }), "היום, אירוע אחד"],
    [saved({ createdAt: "2026-12-27T10:00:00Z", events: [event(), timed()] }), "אתמול, 2 אירועים"],
    [saved({ createdAt: "2026-12-22T10:00:00Z" }), "22.12"],
  ])("%#", (b, label) => expect(bundleCaption(b, NOW)).toBe(label));
});

describe("tasksLeftLabel", () => {
  const done = task({ completed: true });
  it.each([
    [[], ""],
    [[done], "הכול בוצע"],
    [[done, task()], "נשארה משימה אחת"],
    [[task(), task()], "נשארו 2 משימות"],
  ])("%#", (tasks, label) => expect(tasksLeftLabel(saved({ tasks }))).toBe(label));
});
