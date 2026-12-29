import { describe, expect, it } from "vitest";
import { taskEvent } from "../../src/domain/taskEvent";
import { upcomingDays } from "../../src/domain/upcoming";
import { before, day, event, saved, task, timed } from "../fixtures";

const TODAY = "2026-12-30";
const names = (days: ReturnType<typeof upcomingDays>) =>
  days.map(({ date, items }) => [date, ...items.map((i) => (i.kind === "event" ? i.event.title : i.task.title))]);

describe("upcomingDays", () => {
  const bundles = [
    saved("a", {
      events: [timed({ childId: "i" }), event({ id: "e2", title: "חנוכה", startDate: "2026-12-29", endDate: "2026-12-31" })],
      tasks: [task({ title: "85 ₪", category: "payment", dueDate: "2027-01-03", childId: "n" }), task({ id: "t2" })],
    }),
    saved("b", {
      events: [timed({ childId: "i" }), timed({ id: "e9", startDate: "2026-12-29", endDate: "2026-12-29" })],
      tasks: [task({ completed: true, dueDate: "2027-01-03" }), task({ id: "t3", dueDate: "2026-12-20" })],
    }),
  ];

  it("puts what is ahead in order, each thing once", () => {
    expect(names(upcomingDays(bundles, TODAY))).toEqual([
      ["2026-12-30", "חנוכה", "אימון"],
      ["2027-01-03", "85 ₪"],
    ]);
  });

  it("can show one child's", () => {
    expect(names(upcomingDays(bundles, TODAY, "n"))).toEqual([["2027-01-03", "85 ₪"]]);
  });
});

describe("taskEvent", () => {
  const defaults = { exam: [], timed: [before(2, "hours")] };

  it("makes an all-day event with a reminder the evening before", () => {
    const payment = task({ title: "85 ₪ לטיול", category: "payment", dueDate: "2027-01-03", childId: "n" });
    expect(taskEvent(payment, defaults)).toEqual({
      id: "task-t1",
      title: "לשלם: 85 ₪ לטיול",
      category: "general",
      startDate: "2027-01-03",
      endDate: "2027-01-03",
      isAllDay: true,
      reminders: [day(1, "21:00")],
      childId: "n",
    });
  });

  it("keeps the hour, with the usual reminders", () => {
    const visit = task({ title: "תור", category: "action", dueDate: "2027-01-03", dueTime: "10:00" });
    expect(taskEvent(visit, defaults)).toMatchObject({ title: "תור", startTime: "10:00", isAllDay: false, reminders: defaults.timed });
  });

  it("needs a date", () => {
    expect(taskEvent(task(), defaults)).toBeUndefined();
  });
});
