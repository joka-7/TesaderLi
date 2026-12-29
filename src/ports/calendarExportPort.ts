import type { CalendarEventItem } from "../domain/models";

/** Hands one event to a calendar. */
export interface CalendarLinkPort {
  linkFor(event: CalendarEventItem): string;
}

/** Hands many events to a calendar as one file. */
export interface CalendarFilePort {
  readonly mimeType: string;
  readonly extension: string;
  /** `scope` keeps event ids from different bundles apart. */
  fileFor(events: readonly CalendarEventItem[], scope: string, now: Date): string;
}
