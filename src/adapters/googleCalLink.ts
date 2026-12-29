import { TIME_ZONE } from "../domain/dates";
import { rangeOf, type EventRange, type Moment } from "../domain/eventRange";
import type { CalendarEventItem } from "../domain/models";
import type { CalendarLinkPort } from "../ports/calendarExportPort";

const TEMPLATE_URL = "https://calendar.google.com/calendar/render";

const compactDate = (date: string): string => date.replaceAll("-", "");
const compactMoment = ({ date, time }: Moment): string => `${compactDate(date)}T${time.replace(":", "")}00`;

function datesParam(range: EventRange): string {
  return range.kind === "all-day"
    ? `${compactDate(range.startDate)}/${compactDate(range.endDate)}`
    : `${compactMoment(range.start)}/${compactMoment(range.end)}`;
}

/** A link that opens Google Calendar with the event filled in. It has no working way to carry reminders, or to say which calendar. */
export const googleCalLink: CalendarLinkPort = {
  linkFor(event: CalendarEventItem): string {
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: event.title,
      dates: datesParam(rangeOf(event)),
      ctz: TIME_ZONE,
    });
    if (event.location) params.set("location", event.location);
    if (event.notes) params.set("details", event.notes);
    return `${TEMPLATE_URL}?${params}`;
  },
};
