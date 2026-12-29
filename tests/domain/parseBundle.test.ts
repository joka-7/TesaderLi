import { describe, expect, it } from "vitest";
import { InvalidReplyError, parseBundle } from "../../src/domain/parseBundle";
import { REPLY } from "../fixtures";

const reply = (value: unknown) => JSON.stringify(value);
const firstEvent = (fields: object) =>
  parseBundle(reply({ events: [{ title: "א", startDate: "2027-01-03", ...fields }] })).events[0];

describe("parseBundle", () => {
  it("reads a full reply and ties tasks to their event", () => {
    const result = parseBundle(REPLY);
    expect(result.title).toBe("עדכון מהכיתה");
    expect(result.events[0]).toEqual({
      id: "e1",
      title: "אימון",
      category: "training",
      startDate: "2026-12-30",
      endDate: "2026-12-30",
      startTime: "17:30",
      isAllDay: false,
      location: "אולם הפיס",
      reminders: [],
    });
    expect(result.tasks.map((t) => t.eventId)).toEqual(["e1", "e1", "e3", "e3"]);
    expect(result.skipped).toBe(0);
  });

  it("finds the JSON inside a chat's own words and code fence", () => {
    expect(parseBundle(`הנה התוצאה:\n\`\`\`json\n${REPLY}\n\`\`\`\nבהצלחה!`).events).toHaveLength(3);
  });

  it.each([
    ["plain words", "לא מצאתי כלום", "not-json"],
    ["a reply that was cut", REPLY.slice(0, 200), "not-json"],
    ["another object", reply({ answer: 1 }), "wrong-shape"],
    ["a list that isn't one", reply({ events: "none" }), "wrong-shape"],
    ["only unusable items", reply({ events: [{ title: "טיול" }], tasks: [7, {}] }), "wrong-shape"],
  ])("refuses %s", (_, text, reason) => {
    expect(() => parseBundle(text)).toThrow(expect.objectContaining({ name: "InvalidReplyError", reason }));
    expect(() => parseBundle(text)).toThrow(InvalidReplyError);
  });

  it("counts the items it had to leave out", () => {
    const result = parseBundle(
      reply({ events: [{ title: "טיול", startDate: "2027-02-30" }, null, { title: "חוג", startDate: "2027-01-05" }] }),
    );
    expect(result).toMatchObject({ skipped: 2, title: "חוג" });
  });

  it("accepts an honest nothing", () => {
    expect(parseBundle(reply({ events: [], tasks: null }))).toEqual({ title: "", events: [], tasks: [], skipped: 0 });
  });

  it("names a bundle of tasks after its first task", () => {
    expect(parseBundle(reply({ tasks: [{ title: "לשלם" }] }))).toMatchObject({
      title: "לשלם",
      tasks: [{ category: "action", completed: false }],
    });
  });

  it.each([
    [{ startTime: "9:05" }, { startTime: "09:05", isAllDay: false }],
    [{ startTime: "17:30:00", endTime: "19:00" }, { startTime: "17:30", endTime: "19:00" }],
    [{ startTime: "25:00" }, { isAllDay: true }],
    [{ startTime: "10:75" }, { isAllDay: true }],
    [{ endDate: "2027-01-05" }, { endDate: "2027-01-05" }],
    [{ endDate: "2027-01-01" }, { endDate: "2027-01-03" }],
    [{ category: "party" }, { category: "general" }],
  ])("reads %o", (fields, expected) => expect(firstEvent(fields)).toMatchObject(expected));

  it("ignores an end time with no start", () => {
    expect(firstEvent({ endTime: "19:00" })).not.toHaveProperty("endTime");
  });
});
