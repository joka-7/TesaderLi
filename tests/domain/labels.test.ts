import { describe, expect, it } from "vitest";
import { bundleCaption, eventWhen, remindersLabel, tasksLeftLabel } from "../../src/domain/labels";
import type { SavedBundle } from "../../src/domain/models";
import { before, bundle, day, event, NOW, task, timed } from "../fixtures";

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
    [[day(3, "09:00"), day(1, "21:00")], "תזכורת 3 ימים לפני ב-9:00 ויום לפני ב-21:00"],
    [[day(2, "10:30")], "תזכורת יומיים לפני ב-10:30"],
    [[day(0, "09:00")], "תזכורת ביום עצמו ב-9:00"],
    [[day(1, "21:00"), day(7, "09:00"), day(2, "09:00")], "תזכורת שבוע לפני ב-9:00, יומיים לפני ב-9:00 ויום לפני ב-21:00"],
    [[], "בלי תזכורת"],
    [[{ kind: "before" as const, amount: 0, unit: "minutes" as const }], "תזכורת בתחילת האירוע"],
  ])("all-day event: %j", (reminders, label) => expect(remindersLabel(event({ reminders }), NOW)).toBe(label));

  it.each([
    [before(1, "minutes"), "תזכורת דקה לפני"],
    [before(45, "minutes"), "תזכורת 45 דקות לפני"],
    [before(1, "hours"), "תזכורת שעה לפני"],
    [before(2, "hours"), "תזכורת שעתיים לפני"],
    [before(1, "days"), "תזכורת יום לפני"],
  ])("event with an hour: %o", (reminder, label) => {
    expect(remindersLabel(timed({ reminders: [reminder] }), NOW)).toBe(label);
  });

  it("puts a hyphen before a number", () => {
    const e = timed({ reminders: [before(30, "minutes"), before(1, "days")] });
    expect(remindersLabel(e, NOW)).toBe("תזכורת יום לפני ו-30 דקות לפני");
  });

  it("says when the reminders have passed", () => {
    expect(remindersLabel(event({ reminders: [day(1, "09:00")] }), new Date("2027-01-06T10:00:00Z"))).toBe("זמן התזכורת עבר");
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
