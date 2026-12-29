import { describe, expect, it } from "vitest";
import { InvalidReplyError, parseBundle } from "../../src/domain/parseBundle";
import { bundle, REPLY } from "../fixtures";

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
    ["only unusable items", reply({ events: [{ startDate: "2027-01-03" }], tasks: [7, {}] }), "wrong-shape"],
  ])("refuses %s", (_, text, reason) => {
    expect(() => parseBundle(text)).toThrow(expect.objectContaining({ name: "InvalidReplyError", reason }));
    expect(() => parseBundle(text)).toThrow(InvalidReplyError);
  });

  it("counts the items it had to leave out, and keeps events without a real date apart", () => {
    const result = parseBundle(
      reply({ events: [null, { title: "חוג", startDate: "2027-01-05" }, { title: "טיול", startDate: "2027-02-30" }] }),
    );
    expect(result).toMatchObject({ skipped: 1, title: "חוג", events: [{ id: "e2" }], undated: [{ id: "e3", title: "טיול" }] });
  });

  it("ties items to the family's children by name, and to no one else", () => {
    const family = [{ id: "n", name: "נועה" }];
    const text = reply({
      events: [{ title: "חוג", startDate: "2027-01-05", child: " נועה " }],
      tasks: [{ title: "ספר", child: "דני" }, { title: "מחברת", child: "נועה", dueDate: "2027-01-05", dueTime: "8:00" }],
    });
    const { events, tasks } = parseBundle(text, family);
    expect(events[0]?.childId).toBe("n");
    expect(tasks.map(({ childId, dueTime }) => [childId, dueTime])).toEqual([[undefined, undefined], ["n", "08:00"]]);
    expect(parseBundle(text).events[0]).not.toHaveProperty("childId");
  });

  it("reads contacts, with the number as the name when there is no other", () => {
    const { contacts } = parseBundle(
      reply({ contacts: [{ name: "רונית", role: "מחנכת", phone: "+972 50-123-4567" }, { name: null, phone: "03-1234567" }, { phone: "7" }] }),
    );
    expect(contacts).toEqual([
      { id: "c1", name: "רונית", role: "מחנכת", phone: "0501234567" },
      { id: "c2", name: "03-123-4567", phone: "031234567" },
    ]);
  });

  it("reads a shopping list, and survives a department or a price it doesn't know", () => {
    const { shopping, title } = parseBundle(
      reply({ shopping: [{ name: "עגבניות", amount: 2, unit: 'ק"ג', department: "produce", price: 7.9 }, { name: "נר", amount: "x", department: "candles", price: -1 }] }),
    );
    expect(title).toBe("רשימת קניות");
    expect(shopping).toEqual([
      { id: "s1", name: "עגבניות", amount: 2, unit: 'ק"ג', department: "produce", price: 7.9, bought: false },
      { id: "s2", name: "נר", amount: 1, department: "other", bought: false },
    ]);
  });

  it("accepts an honest nothing", () => {
    expect(parseBundle(reply({ events: [], tasks: null }))).toEqual({
      ...bundle(),
      title: "",
      undated: [],
    });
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
