/** Choosing a calendar for each event of a bundle, and adding events to it. */

import { useEffect, useState } from "react";
import { addStateOf, markAdded, type AddState } from "../domain/calendarAdds";
import type { CalendarEventItem, SavedBundle } from "../domain/models";
import type { CalendarConnection } from "../ports/calendarAccountPort";
import { errorText, type ErrorText } from "./errorText";
import type { CalendarAccount } from "./useCalendarAccount";

export interface CalendarAdds {
  readonly calendars: CalendarConnection["calendars"];
  readonly calendarOf: (event: CalendarEventItem) => string;
  readonly stateOf: (event: CalendarEventItem) => AddState;
  /** Names of the calendars that hold the event already. */
  readonly holding: (event: CalendarEventItem) => readonly string[];
  readonly choose: (event: CalendarEventItem, calendarId: string) => void;
  /** Call it directly from a tap: Google's window may have to open. */
  readonly add: (events: readonly CalendarEventItem[]) => Promise<void>;
  readonly isBusy: boolean;
  /** What went wrong, and with which event. */
  readonly problem: (ErrorText & { readonly eventId: string }) | null;
}

export type UpdateBundle = (change: (bundle: SavedBundle) => SavedBundle) => void;

/** `null` while no calendar account is connected. */
export function useCalendarAdds(
  bundle: SavedBundle,
  account: CalendarAccount | null,
  onUpdate: UpdateBundle,
  /** The event as the calendar should get it. */
  asEntry: (event: CalendarEventItem) => CalendarEventItem,
): CalendarAdds | null {
  const connection = account?.connection ?? null;
  // The choice of last time, fixed while this message is open: picking a
  // calendar for one event must not move the others.
  const [firstChoice] = useState(connection?.lastCalendarId);
  const [chosen, setChosen] = useState<Readonly<Record<string, string>>>({});
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<CalendarAdds["problem"]>(null);

  const port = connection ? account?.port : undefined;
  useEffect(() => {
    // Ready before the first tap; a failure is explained at the tap itself.
    port?.prepare().catch(() => undefined);
  }, [port]);

  if (!account || !connection) return null;
  const { calendars } = connection;
  const isKnown = (id: string | undefined): id is string => calendars.some((calendar) => calendar.id === id);

  function calendarOf(event: CalendarEventItem): string {
    const heldBy = bundle.added?.find((a) => a.eventId === event.id)?.calendarId;
    return [chosen[event.id], heldBy, firstChoice].find(isKnown) ?? connection?.lastCalendarId ?? "";
  }

  async function add(events: readonly CalendarEventItem[]): Promise<void> {
    if (!account) return;
    setIsBusy(true);
    setProblem(null);
    for (const event of events) {
      const calendarId = calendarOf(event);
      try {
        const entry = asEntry(event);
        await account.port.add(calendarId, bundle.id, entry);
        onUpdate((now) => markAdded(now, entry, calendarId));
      } catch (error) {
        console.error(error);
        setProblem({ ...errorText(error), eventId: event.id });
        break;
      }
    }
    setIsBusy(false);
  }

  return {
    calendars,
    calendarOf,
    stateOf: (event) => addStateOf(bundle, asEntry(event), calendarOf(event)),
    holding: (event) =>
      (bundle.added ?? []).flatMap((a) =>
        a.eventId === event.id ? calendars.filter((c) => c.id === a.calendarId).map((c) => c.name) : [],
      ),
    choose(event, calendarId) {
      setChosen((now) => ({ ...now, [event.id]: calendarId }));
      account.rememberCalendar(calendarId);
    },
    add,
    isBusy,
    problem,
  };
}
