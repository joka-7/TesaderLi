/**
 * The user's own Google Calendar, straight from the browser: Google Identity
 * Services for a short-lived access token, then the Calendar API. The token
 * stays in this module's memory and is gone when the page closes.
 */

import { TIME_ZONE } from "../domain/dates";
import { hash } from "../domain/deduplicator";
import { rangeOf } from "../domain/eventRange";
import type { CalendarEventItem } from "../domain/models";
import { minutesBeforeStart, upcomingReminders } from "../domain/reminders";
import { INSTALLED_NAME, t } from "../i18n";
import {
  CalendarAccountError,
  type CalendarAccess,
  type CalendarAccountPort,
  type CalendarConnection,
  type WritableCalendar,
} from "../ports/calendarAccountPort";
import { loadGoogleOAuth, type GoogleOAuth } from "./googleOAuth";

const API = "https://www.googleapis.com/calendar/v3";
const SCOPES: Readonly<Record<CalendarAccess, readonly string[]>> = {
  /** To make calendars, and to touch nothing but those. */
  own: ["https://www.googleapis.com/auth/calendar.app.created"],
  /** To list the calendars, and to add events to any of them, shared ones included. */
  all: [
    "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
    "https://www.googleapis.com/auth/calendar.events",
  ],
};
const ROLES_THAT_WRITE = new Set<unknown>(["owner", "writer", "writerWithoutPrivateAccess"]);

const EXPIRY_MARGIN_MS = 60_000;
const TIMEOUT_MS = 20_000;

/** Google can't remind after an event has started, and an all-day one starts at midnight. */
const isBeforeStart = (minutes: number): boolean => minutes >= 0;

/** The Calendar API's event resource, with the reminders that are still ahead. */
export function toGoogleEvent(event: CalendarEventItem, now: Date) {
  const range = rangeOf(event);
  const [start, end] =
    range.kind === "all-day"
      ? [{ date: range.startDate }, { date: range.endDate }]
      : [range.start, range.end].map(({ date, time }) => ({ dateTime: `${date}T${time}:00`, timeZone: TIME_ZONE }));
  return {
    summary: event.title,
    location: event.location ?? "",
    description: event.notes ?? "",
    start,
    end,
    transparency: range.kind === "all-day" ? "transparent" : "opaque",
    reminders: {
      useDefault: false,
      overrides: upcomingReminders(event, now)
        .map((reminder) => minutesBeforeStart(event, reminder))
        .filter(isBeforeStart)
        .map((minutes) => ({ method: "popup", minutes })),
    },
  };
}

/** A fixed id per event and calendar (Google allows 0-9 and a-v), so a second tap can't add a second copy. */
export function googleEventId(scope: string, eventId: string, calendarId: string): string {
  return `${scope.toLowerCase().replace(/[^0-9a-v]/g, "")}${hash(eventId)}${hash(calendarId)}`;
}

interface GoogleError {
  readonly error?: { readonly message?: string; readonly errors?: readonly { readonly reason?: string }[] };
}

async function refusal(response: Response): Promise<CalendarAccountError> {
  const { error } = (await response.json().catch(() => ({}))) as GoogleError;
  const isMissingScope = error?.errors?.some(({ reason }) => reason === "insufficientPermissions") ?? false;
  return new CalendarAccountError(
    isMissingScope ? "permissions-missing" : "refused",
    error?.message ?? `HTTP ${response.status}`,
  );
}

const isGone = ({ status }: Response): boolean => status === 404 || status === 410;

function readCalendars(body: unknown): readonly WritableCalendar[] {
  const items = (body as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return [];
  return items.flatMap((item: Record<string, unknown>) => {
    const { id, summary, summaryOverride, primary, accessRole } = item;
    if (typeof id !== "string" || !ROLES_THAT_WRITE.has(accessRole)) return [];
    const isPrimary = primary === true;
    const name = [summaryOverride, summary].find((n): n is string => typeof n === "string" && n !== "") ?? id;
    // Google names the main calendar after the account's address until it is renamed.
    return [{ id, name: isPrimary && name === id ? t.calendar.main : name, isPrimary }];
  });
}

export interface GoogleCalendarOptions {
  readonly clientId: string;
  /** What was connected last time, so Google doesn't ask for it all again. */
  readonly connection: () => CalendarConnection | null;
}

export interface GoogleCalendarDeps {
  readonly loadOAuth: () => Promise<GoogleOAuth>;
  readonly fetch: typeof fetch;
  readonly now: () => number;
}

export function googleCalendarAccount(
  { clientId, connection }: GoogleCalendarOptions,
  deps: GoogleCalendarDeps = {
    loadOAuth: loadGoogleOAuth,
    fetch: (...args) => fetch(...args),
    now: () => Date.now(),
  },
): CalendarAccountPort {
  let oauth: GoogleOAuth | null = null;
  let token: { readonly value: string; readonly access: CalendarAccess; readonly expiresAt: number } | null = null;

  async function load(): Promise<GoogleOAuth> {
    try {
      oauth ??= await deps.loadOAuth();
      return oauth;
    } catch (cause) {
      throw new CalendarAccountError("offline", "", { cause });
    }
  }

  function askGoogle(google: GoogleOAuth, access: CalendarAccess): Promise<string> {
    const known = connection();
    // A primary calendar's id is its account's address.
    const hint = known?.calendars.find((calendar) => calendar.isPrimary)?.id;
    const scopes = SCOPES[access];
    return new Promise((resolve, reject) => {
      const client = google.initTokenClient({
        client_id: clientId,
        scope: scopes.join(" "),
        // Once connected, Google asks only for what isn't approved yet.
        prompt: known?.access === access ? "" : "select_account",
        ...(hint ? { login_hint: hint } : {}),
        callback(response) {
          if (response.error || !response.access_token) {
            reject(new CalendarAccountError("not-completed", response.error_description ?? response.error ?? ""));
          } else if (!google.hasGrantedAllScopes(response, ...scopes)) {
            reject(new CalendarAccountError("permissions-missing"));
          } else {
            const lifetime = Number(response.expires_in ?? 0) * 1000 - EXPIRY_MARGIN_MS;
            token = { value: response.access_token, access, expiresAt: deps.now() + lifetime };
            resolve(token.value);
          }
        },
        error_callback({ type }) {
          reject(new CalendarAccountError(type === "popup_failed_to_open" ? "popup-blocked" : "not-completed"));
        },
      });
      client.requestAccessToken();
    });
  }

  /** Not async on purpose: the window has to open within the tap that called this. */
  function accessToken(access: CalendarAccess): Promise<string> {
    if (token?.access === access && token.expiresAt > deps.now()) return Promise.resolve(token.value);
    return oauth ? askGoogle(oauth, access) : load().then((google) => askGoogle(google, access));
  }

  async function call(path: string, method: "GET" | "POST" | "PATCH", bearer: string, body?: object): Promise<Response> {
    let response: Response;
    try {
      response = await deps.fetch(`${API}${path}`, {
        method,
        headers: { Authorization: `Bearer ${bearer}`, ...(body ? { "Content-Type": "application/json" } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (cause) {
      throw new CalendarAccountError("offline", "", { cause });
    }
    if (response.status === 401) {
      token = null;
      throw new CalendarAccountError("expired");
    }
    return response;
  }

  /** The calendar the app made for itself, or a new one when it isn't in this account. */
  async function ownCalendar(bearer: string, knownId: string | undefined): Promise<readonly WritableCalendar[]> {
    const known = knownId ? await call(`/calendars/${encodeURIComponent(knownId)}`, "GET", bearer) : undefined;
    if (known && !known.ok && !isGone(known)) throw await refusal(known);
    const response = known?.ok
      ? known
      : await call("/calendars", "POST", bearer, { summary: INSTALLED_NAME, timeZone: TIME_ZONE });
    if (!response.ok) throw await refusal(response);
    const { id } = ((await response.json()) ?? {}) as { id?: unknown };
    if (typeof id !== "string") throw new CalendarAccountError("refused", "The new calendar came back without an id");
    return [{ id, name: INSTALLED_NAME, isPrimary: false }];
  }

  return {
    async prepare() {
      await load();
    },

    async connect(access, ownCalendarId) {
      const bearer = await accessToken(access);
      if (access === "own") return ownCalendar(bearer, ownCalendarId);
      const response = await call("/users/me/calendarList?maxResults=250", "GET", bearer);
      if (!response.ok) throw await refusal(response);
      const calendars = readCalendars(await response.json());
      if (calendars.length === 0) throw new CalendarAccountError("refused", "No calendar this account can add to");
      return calendars;
    },

    async add(calendarId, scope, event) {
      const bearer = await accessToken(connection()?.access ?? "all");
      const events = `/calendars/${encodeURIComponent(calendarId)}/events`;
      const id = googleEventId(scope, event.id, calendarId);
      const content = toGoogleEvent(event, new Date(deps.now()));
      const inserted = await call(events, "POST", bearer, { id, ...content });
      if (inserted.ok) return;
      if (isGone(inserted)) throw new CalendarAccountError("calendar-gone");
      if (inserted.status !== 409) throw await refusal(inserted);

      // It is there already, or was deleted there: bring it back and up to date.
      // An update merges, so the kind of time the event no longer has is cleared by name.
      const noTime = { date: null, dateTime: null, timeZone: null };
      const updated = await call(`${events}/${id}`, "PATCH", bearer, {
        ...content,
        status: "confirmed",
        start: { ...noTime, ...content.start },
        end: { ...noTime, ...content.end },
      });
      if (!updated.ok) throw await refusal(updated);
    },

    async disconnect() {
      const current = token;
      token = null;
      if (!oauth || !current || current.expiresAt <= deps.now()) return false;
      const google = oauth;
      return new Promise((resolve) => google.revoke(current.value, ({ successful }) => resolve(successful)));
    },
  };
}
