import { TIME_ZONE } from "../domain/dates";
import { rangeOf, type Moment } from "../domain/eventRange";
import type { CalendarEventItem } from "../domain/models";
import { minutesBeforeStart, upcomingReminders } from "../domain/reminders";
import type { CalendarFilePort } from "../ports/calendarExportPort";

const MAX_LINE_BYTES = 75;
const encoder = new TextEncoder();

/** Israel's clock changes since 2013: the Friday before March's last Sunday, and October's last Sunday. */
const TIME_ZONE_LINES = [
  "BEGIN:VTIMEZONE",
  `TZID:${TIME_ZONE}`,
  "BEGIN:DAYLIGHT",
  "DTSTART:20130329T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=FR;BYMONTHDAY=23,24,25,26,27,28,29",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0300",
  "TZNAME:IDT",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "DTSTART:20131027T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "TZOFFSETFROM:+0300",
  "TZOFFSETTO:+0200",
  "TZNAME:IST",
  "END:STANDARD",
  "END:VTIMEZONE",
];

/** RFC 5545 §3.3.11 */
function escapeText(text: string): string {
  return text
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** RFC 5545 §3.1: at most 75 bytes a line, never cutting a character in half. */
function fold(line: string): string {
  const lines: string[] = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > MAX_LINE_BYTES) {
      lines.push(current);
      current = " ";
      bytes = 1;
    }
    current += char;
    bytes += size;
  }
  return [...lines, current].join("\r\n");
}

const compactDate = (date: string): string => date.replaceAll("-", "");
const compactMoment = ({ date, time }: Moment): string => `${compactDate(date)}T${time.replace(":", "")}00`;
const utcStamp = (instant: Date): string => `${instant.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;

function rangeLines(event: CalendarEventItem): string[] {
  const range = rangeOf(event);
  if (range.kind === "all-day") {
    return [
      `DTSTART;VALUE=DATE:${compactDate(range.startDate)}`,
      `DTEND;VALUE=DATE:${compactDate(range.endDate)}`,
      "TRANSP:TRANSPARENT",
    ];
  }
  return [
    `DTSTART;TZID=${TIME_ZONE}:${compactMoment(range.start)}`,
    `DTEND;TZID=${TIME_ZONE}:${compactMoment(range.end)}`,
  ];
}

/** RFC 5545 §3.8.6.3: hours and minutes are exact time, so a clock change can't move the alarm. */
function trigger(minutesBefore: number): string {
  const total = Math.abs(minutesBefore);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const duration = `PT${hours ? `${hours}H` : ""}${minutes || !hours ? `${minutes}M` : ""}`;
  return minutesBefore > 0 ? `-${duration}` : duration;
}

function eventLines(event: CalendarEventItem, scope: string, now: Date): string[] {
  return [
    "BEGIN:VEVENT",
    `UID:${scope}-${event.id}@tesaderli`,
    `DTSTAMP:${utcStamp(now)}`,
    ...rangeLines(event),
    `SUMMARY:${escapeText(event.title)}`,
    ...(event.location ? [`LOCATION:${escapeText(event.location)}`] : []),
    ...(event.notes ? [`DESCRIPTION:${escapeText(event.notes)}`] : []),
    ...upcomingReminders(event, now).flatMap((reminder) => [
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(event.title)}`,
      `TRIGGER:${trigger(minutesBeforeStart(event, reminder))}`,
      "END:VALARM",
    ]),
    "END:VEVENT",
  ];
}

/** An RFC 5545 calendar file, reminders included. */
export const icsExporter: CalendarFilePort = {
  mimeType: "text/calendar;charset=utf-8",
  extension: "ics",
  fileFor(events, scope, now) {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//TesaderLi//TesaderLi//HE",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      ...TIME_ZONE_LINES,
      ...events.flatMap((event) => eventLines(event, scope, now)),
      "END:VCALENDAR",
    ];
    return `${lines.map(fold).join("\r\n")}\r\n`;
  },
};
