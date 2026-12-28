import type { CalendarEventItem } from "../domain/models";

/** A calendar the user may add events to. */
export interface WritableCalendar {
  readonly id: string;
  readonly name: string;
  readonly isPrimary: boolean;
}

/** What is remembered about a connected account. Never its access token. */
export interface CalendarConnection {
  readonly calendars: readonly WritableCalendar[];
  /** Offered first on the next event. */
  readonly lastCalendarId: string;
}

export type CalendarAccountErrorCode =
  | "popup-blocked"
  | "not-completed"
  | "permissions-missing"
  | "expired"
  | "offline"
  | "refused";

export class CalendarAccountError extends Error {
  readonly code: CalendarAccountErrorCode;
  /** The service's own words, when it gave any. */
  readonly detail: string;

  constructor(code: CalendarAccountErrorCode, detail = "", options?: ErrorOptions) {
    super(detail ? `${code}: ${detail}` : code, options);
    this.name = "CalendarAccountError";
    this.code = code;
    this.detail = detail;
  }
}

/**
 * Puts events straight into the user's own calendar account.
 *
 * `connect` and `add` may open a sign-in window, so call them directly from a
 * tap: browsers block a window that opens later. Both reject with a
 * {@link CalendarAccountError}.
 */
export interface CalendarAccountPort {
  /** Get ready ahead of a tap, so the window can open at once. */
  prepare(): Promise<void>;
  connect(): Promise<readonly WritableCalendar[]>;
  /** Adding the same `scope` and event again updates it instead of doubling it. */
  add(calendarId: string, scope: string, event: CalendarEventItem): Promise<void>;
  /** Resolves to whether the service itself also cancelled the permission. */
  disconnect(): Promise<boolean>;
}
