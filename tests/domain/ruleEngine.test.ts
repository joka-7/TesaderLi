import { describe, expect, it } from "vitest";
import { applyRules, DEFAULT_RULES, defaultReminders, plainTitle } from "../../src/domain/ruleEngine";
import { before, bundle, day, event, task, timed } from "../fixtures";

const exam = event({ title: "מבחן בחשבון", category: "exam", startDate: "2027-01-03", endDate: "2027-01-03" });
const only = (e: ReturnType<typeof event>) => applyRules(bundle({ events: [e] })).events[0];

describe("applyRules", () => {
  it("prefixes an exam and reminds 3 days before at 9:00 and the evening before", () => {
    expect(only(exam)).toMatchObject({ title: "📝 מבחן בחשבון", isAllDay: true, reminders: [day(3, "09:00"), day(1, "21:00")] });
  });

  it.each(["📝 מבחן בחשבון", "📝מבחן בחשבון"])("doesn't prefix %s again", (title) => {
    expect(only({ ...exam, title })?.title).toBe("📝 מבחן בחשבון");
  });

  it("gives the same result when run twice", () => {
    const once = applyRules(bundle({ events: [exam, timed({ id: "e2" })] }));
    expect(applyRules(once)).toEqual(once);
  });

  it("keeps the hour of an exam that has one", () => {
    expect(only({ ...exam, startTime: "09:00", isAllDay: false })).toMatchObject({ isAllDay: false, startTime: "09:00" });
  });

  it("makes an event without an hour an all-day one", () => {
    expect(only(event({ isAllDay: false }))?.isAllDay).toBe(true);
  });

  it("drops duplicates, whatever their prefix", () => {
    const result = applyRules(bundle({ events: [exam, { ...exam, id: "e2", title: "📝 מבחן בחשבון" }] }));
    expect(result.events.map((e) => e.id)).toEqual(["e1"]);
  });

  it("uses the rules it is given", () => {
    const rules = { examPrefix: "", reminders: { ...DEFAULT_RULES.reminders, exam: [day(7, "08:00")] } };
    expect(applyRules(bundle({ events: [exam] }), rules).events[0]).toMatchObject({
      title: "מבחן בחשבון",
      reminders: [day(7, "08:00")],
    });
  });
});

describe("defaultReminders", () => {
  const defaults = { exam: [day(1, "20:00")], timed: [before(30, "minutes")] };

  it.each([
    ["exam", true, defaults.exam],
    ["exam", false, defaults.exam],
    ["training", false, defaults.timed],
    ["school_event", false, defaults.timed],
    ["general", false, defaults.timed],
    ["school_event", true, defaults.exam],
  ] as const)("%s, all day %s", (category, isAllDay, expected) => {
    expect(defaultReminders({ category, isAllDay }, defaults)).toEqual(expected);
  });
});

describe("plainTitle", () => {
  it("removes the exam prefix only", () => {
    expect(plainTitle(event({ title: "📝 מבחן" }))).toBe("מבחן");
    expect(plainTitle(event({ title: "טיול" }))).toBe("טיול");
  });
});

describe("tasks", () => {
  it("pass through the rules untouched", () => {
    expect(applyRules(bundle({ tasks: [task()] })).tasks).toEqual([task()]);
  });
});
