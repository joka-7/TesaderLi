import { describe, expect, it } from "vitest";
import { applyRules, DEFAULT_RULES, plainTitle, reminderEvents, withReminders } from "../../src/domain/ruleEngine";
import { bundle, event, NOW, task, timed } from "../fixtures";

const exam = event({ title: "מבחן בחשבון", category: "exam", startDate: "2027-01-03", endDate: "2027-01-03" });
const only = (e: ReturnType<typeof event>) => applyRules(bundle({ events: [e] })).events[0];

describe("applyRules", () => {
  it("prefixes an exam and reminds 3 days and 1 day before", () => {
    expect(only(exam)).toMatchObject({ title: "📝 מבחן בחשבון", isAllDay: true, reminders: ["-P3D", "-P1D"] });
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
    const rules = { ...DEFAULT_RULES, examPrefix: "", examReminders: ["-P7D"] as const };
    expect(applyRules(bundle({ events: [exam] }), rules).events[0]).toMatchObject({
      title: "מבחן בחשבון",
      reminders: ["-P7D"],
    });
  });
});

describe("withReminders", () => {
  it.each([
    ["training", false, ["-PT2H"]],
    ["school_event", false, ["-PT2H"]],
    ["general", false, []],
    ["training", true, []],
  ] as const)("%s, all day %s", (category, isAllDay, reminders) => {
    expect(withReminders(timed({ category, isAllDay })).reminders).toEqual(reminders);
  });
});

describe("plainTitle", () => {
  it("removes the exam prefix only", () => {
    expect(plainTitle(event({ title: "📝 מבחן" }))).toBe("מבחן");
    expect(plainTitle(event({ title: "טיול" }))).toBe("טיול");
  });
});

describe("reminderEvents", () => {
  const ruled = withReminders({ ...exam, title: "📝 מבחן בחשבון", notes: "שברים" });

  it("makes an all-day event for each day-based reminder", () => {
    expect(reminderEvents(ruled, NOW).map(({ event: e }) => [e.startDate, e.title, e.isAllDay, e.notes])).toEqual([
      ["2026-12-31", "תזכורת: בעוד 3 ימים מבחן בחשבון", true, "שברים"],
      ["2027-01-02", "תזכורת: מחר מבחן בחשבון", true, "שברים"],
    ]);
  });

  it("leaves out a reminder whose day has passed", () => {
    expect(reminderEvents(ruled, new Date("2027-01-01T10:00:00Z")).map((r) => r.daysBefore)).toEqual([1]);
  });

  it("leaves out reminders of hours", () => {
    expect(reminderEvents(withReminders(timed()), NOW)).toEqual([]);
  });
});

describe("tasks", () => {
  it("pass through the rules untouched", () => {
    expect(applyRules(bundle({ tasks: [task()] })).tasks).toEqual([task()]);
  });
});
