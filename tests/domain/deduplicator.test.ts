import { describe, expect, it } from "vitest";
import { deduplicate, eventSignature } from "../../src/domain/deduplicator";
import { bundle, event, task, timed } from "../fixtures";

describe("eventSignature", () => {
  it("ignores punctuation, spacing, case and emoji", () => {
    expect(eventSignature(event({ title: "Zoom - הורים!" }))).toBe(eventSignature(event({ title: "🎉 zoom הורים" })));
  });

  it.each([
    ["title", { title: "אחר" }],
    ["date", { startDate: "2026-12-31" }],
    ["time", { startTime: "18:00" }],
  ])("differs by %s", (_, change) => {
    expect(eventSignature(timed(change))).not.toBe(eventSignature(timed()));
  });
});

describe("deduplicate", () => {
  it("keeps the first of two equal events and moves its tasks", () => {
    const result = deduplicate(
      bundle({
        events: [timed(), timed({ id: "e2", title: "אימון." })],
        tasks: [task({ eventId: "e2" }), task({ id: "t2", title: "כדור", eventId: "e1" })],
      }),
    );
    expect(result.events.map((e) => e.id)).toEqual(["e1"]);
    expect(result.tasks.map((t) => [t.id, t.eventId])).toEqual([["t1", "e1"], ["t2", "e1"]]);
  });

  it("drops a repeated task, but not the same thing for another event", () => {
    const result = deduplicate(
      bundle({
        events: [timed(), event({ id: "e2" })],
        tasks: [
          task({ eventId: "e1" }),
          task({ id: "t2", eventId: "e1" }),
          task({ id: "t3", eventId: "e2" }),
          task({ id: "t4", dueDate: "2027-01-01" }),
        ],
      }),
    );
    expect(result.tasks.map((t) => t.id)).toEqual(["t1", "t3", "t4"]);
  });
});
