import { describe, expect, it } from "vitest";
import { icsExporter } from "../../src/adapters/icsExporter";
import { before, day, event, NOW, timed } from "../fixtures";

const fileFor = (...events: ReturnType<typeof event>[]) => icsExporter.fileFor(events, "b1", NOW);
/** Undo line folding, the way a calendar reads the file. */
const linesOf = (ics: string) => ics.replaceAll("\r\n ", "").split("\r\n");

describe("icsExporter", () => {
  it("wraps every event in one calendar with its time zone", () => {
    const lines = linesOf(fileFor(event(), timed({ id: "e2" })));
    expect(lines.slice(0, 2)).toEqual(["BEGIN:VCALENDAR", "VERSION:2.0"]);
    expect(lines.slice(-2)).toEqual(["END:VCALENDAR", ""]);
    expect(lines.filter((l) => l === "BEGIN:VEVENT")).toHaveLength(2);
    expect(lines).toContain("TZID:Asia/Jerusalem");
    expect(lines).toContain("UID:b1-e2@tesaderli");
    expect(lines).toContain("DTSTAMP:20261228T213000Z");
  });

  it("writes dates for all-day events and Israel time for the others", () => {
    const lines = linesOf(fileFor(event(), timed({ endTime: "19:00" })));
    expect(lines).toContain("DTSTART;VALUE=DATE:20270107");
    expect(lines).toContain("DTEND;VALUE=DATE:20270108");
    expect(lines).toContain("DTSTART;TZID=Asia/Jerusalem:20261230T173000");
    expect(lines).toContain("DTEND;TZID=Asia/Jerusalem:20261230T190000");
  });

  const triggersOf = (e: ReturnType<typeof event>) =>
    linesOf(fileFor(e)).flatMap((line) => (line.startsWith("TRIGGER:") ? [line.slice(8)] : []));

  it("adds an alarm for each reminder", () => {
    const lines = linesOf(fileFor(event({ reminders: [day(3, "09:00"), day(1, "21:00")] })));
    expect(lines.filter((l) => l === "BEGIN:VALARM")).toHaveLength(2);
    expect(lines.filter((l) => l === "ACTION:DISPLAY")).toHaveLength(2);
  });

  it.each([
    ["all-day", event({ reminders: [day(3, "09:00"), day(1, "21:00")] }), ["-PT63H", "-PT3H"]],
    ["all-day, on the day itself", event({ reminders: [day(0, "09:30")] }), ["PT9H30M"]],
    ["with an hour", timed({ reminders: [before(1, "days"), before(2, "hours"), before(10, "minutes")] }), ["-PT24H", "-PT2H", "-PT10M"]],
    ["across a clock change", event({ startDate: "2027-03-28", endDate: "2027-03-28", reminders: [day(3, "09:00")] }), ["-PT62H"]],
    ["at midnight itself", event({ reminders: [day(0, "00:00")] }), ["PT0M"]],
    ["already passed", event({ startDate: "2026-12-29", endDate: "2026-12-29", reminders: [day(3, "09:00")] }), []],
  ])("times the alarm: %s", (_, e, triggers) => expect(triggersOf(e)).toEqual(triggers));

  it("escapes text and keeps notes on one logical line", () => {
    const lines = linesOf(fileFor(event({ location: "אולם א; קומה 2", notes: "מים, כובע\r\nC:\\temp\nסוף" })));
    expect(lines).toContain("LOCATION:אולם א\\; קומה 2");
    expect(lines).toContain("DESCRIPTION:מים\\, כובע\\nC:\\\\temp\\nסוף");
  });

  it("folds at 75 bytes without breaking Hebrew or emoji", () => {
    const notes = "📝 להביא מחברת ועט ".repeat(12).trim();
    const ics = fileFor(event({ notes }));
    const encoder = new TextEncoder();
    for (const line of ics.split("\r\n")) expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    expect(ics).not.toMatch(/[^\r]\n/);
    expect(linesOf(ics)).toContain(`DESCRIPTION:${notes}`);
  });
});
