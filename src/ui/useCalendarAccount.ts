/** The connected calendar account as the screens see it. */

import { useState } from "react";
import type { CalendarAccountPort, CalendarConnection } from "../ports/calendarAccountPort";
import type { StoragePort } from "../ports/storagePort";

export interface CalendarAccount {
  readonly port: CalendarAccountPort;
  readonly connection: CalendarConnection | null;
  /** Connect, or refresh the list of calendars. Call it directly from a tap. */
  readonly connect: () => Promise<void>;
  /** Resolves to whether Google's side was cancelled too. */
  readonly disconnect: () => Promise<boolean>;
  readonly rememberCalendar: (calendarId: string) => void;
}

/** `null` when this copy of the app was built without a Google client id. */
export function useCalendarAccount(port: CalendarAccountPort | null, storage: StoragePort): CalendarAccount | null {
  const [connection, setConnection] = useState(() => storage.loadConnection());
  if (!port) return null;

  function keep(next: CalendarConnection | null): void {
    setConnection(next);
    try {
      storage.saveConnection(next);
    } catch (error) {
      console.error(error); // blocked storage: the choice lasts until the page closes
    }
  }

  return {
    port,
    connection,
    async connect() {
      const calendars = await port.connect();
      const start =
        calendars.find((c) => c.id === connection?.lastCalendarId) ?? calendars.find((c) => c.isPrimary) ?? calendars[0];
      keep(start ? { calendars, lastCalendarId: start.id } : null);
    },
    disconnect() {
      keep(null);
      return port.disconnect();
    },
    rememberCalendar(lastCalendarId) {
      if (connection) keep({ ...connection, lastCalendarId });
    },
  };
}
