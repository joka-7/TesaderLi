import { describe, expect, it } from "vitest";
import { icsExporter } from "../../src/adapters/icsExporter";
import { event, NOW, timed } from "../fixtures";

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

  it("adds an alarm for each reminder", () => {
    const lines = linesOf(fileFor(event({ reminders: ["-P3D", "-P1D"] }), timed({ reminders: ["-PT2H"] })));
    expect(lines.filter((l) => l.startsWith("TRIGGER"))).toEqual(["TRIGGER:-P3D", "TRIGGER:-P1D", "TRIGGER:-PT2H"]);
    expect(lines.filter((l) => l === "BEGIN:VALARM")).toHaveLength(3);
    expect(lines.filter((l) => l === "ACTION:DISPLAY")).toHaveLength(3);
  });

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
