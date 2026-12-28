import { describe, expect, it } from "vitest";
import { bundleCaption, eventWhen, remindersLabel, tasksLeftLabel } from "../../src/domain/labels";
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

describe("remindersLabel", () => {
  it.each([
    [["-P3D", "-P1D"], "תזכורת 3 ימים לפני ויום לפני"],
    [["-P2D"], "תזכורת יומיים לפני"],
    [["-PT1H"], "תזכורת שעה לפני"],
    [["-PT2H"], "תזכורת שעתיים לפני"],
    [["-PT5H"], "תזכורת 5 שעות לפני"],
    [[], ""],
  ] as const)("%j", (reminders, label) => expect(remindersLabel(event({ reminders }), NOW)).toBe(label));

  it("is empty once the reminders have passed", () => {
    expect(remindersLabel(event({ reminders: ["-P1D"] }), new Date("2027-01-06T10:00:00Z"))).toBe("");
  });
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
