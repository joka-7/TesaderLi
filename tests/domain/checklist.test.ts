import { describe, expect, it } from "vitest";
import { groupTasks, taskDetail } from "../../src/domain/checklist";
import { bundle, event, task, timed } from "../fixtures";

const training = timed();
const zoom = event({ id: "e2", title: "Zoom הורים", category: "general" });
const exam = event({ id: "e3", title: "📝 מבחן", category: "exam" });

describe("groupTasks", () => {
  it("groups equipment by event, then payments, then the rest", () => {
    const result = groupTasks(
      bundle({
        events: [training, zoom, exam],
        tasks: [
          task({ id: "a", category: "action" }),
          task({ id: "p", category: "payment" }),
          task({ id: "w", eventId: "e1" }),
          task({ id: "s", eventId: "e1" }),
          task({ id: "z", eventId: "e2" }),
          task({ id: "x", eventId: "e3" }),
          task({ id: "n" }),
        ],
      }),
    );
    expect(result.map((g) => [g.heading, g.tasks.map((t) => t.id).join("")])).toEqual([
      ["להביא לאימון", "ws"],
      ["להביא ל-Zoom הורים", "z"],
      ["להביא למבחן", "x"],
      ["להביא", "n"],
      ["תשלומים", "p"],
      ["לעשות", "a"],
    ]);
  });
});

describe("taskDetail", () => {
  const all = bundle({ events: [training] });

  it.each([
    ["equipment, the event's day", task({ eventId: "e1" }), "יום רביעי 30.12"],
    ["equipment, its own day", task({ dueDate: "2027-01-03" }), "יום ראשון 3.1"],
    ["equipment, no day", task(), ""],
    ["a deadline", task({ category: "payment", dueDate: "2027-01-03", eventId: "e1" }), "עד יום ראשון 3.1"],
    ["what it is for", task({ category: "action", eventId: "e1" }), "לאימון ביום רביעי 30.12"],
    ["nothing known", task({ category: "action" }), ""],
  ])("%s", (_, item, expected) => expect(taskDetail(all, item)).toBe(expected));
});
