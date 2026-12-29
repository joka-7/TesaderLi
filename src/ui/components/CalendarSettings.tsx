import { useState } from "react";
import { t } from "../../i18n";
import type { CalendarAccess } from "../../ports/calendarAccountPort";
import { errorText, type ErrorText } from "../errorText";
import type { CalendarAccount } from "../useCalendarAccount";
import { Alert } from "./Alert";

export interface CalendarSettingsProps {
  readonly account: CalendarAccount;
}

/** Folded until asked for: nothing is loaded from Google before it is opened. */
export function CalendarSettings({ account }: CalendarSettingsProps) {
  const { connection } = account;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<ErrorText | null>(null);
  const [isLeftAtGoogle, setIsLeftAtGoogle] = useState(false);

  async function connect(access: CalendarAccess): Promise<void> {
    setBusy(true);
    setProblem(null);
    setIsLeftAtGoogle(false);
    try {
      await account.connect(access);
    } catch (error) {
      console.error(error);
      setProblem(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function disconnect(): Promise<void> {
    setProblem(null);
    setIsLeftAtGoogle(!(await account.disconnect()));
  }

  const owner = connection?.calendars.find((calendar) => calendar.isPrimary)?.id;

  return (
    <details
      className="card py-0"
      onToggle={(event) => {
        // A failure shows up at the tap that needs Google, with a line that explains it.
        if (event.currentTarget.open) account.port.prepare().catch(() => undefined);
      }}
    >
      <summary className="cursor-pointer py-3.5 font-bold">
        {t.calendar.title} <span className="ms-1 rounded-full bg-note px-2 py-0.5 text-xs font-medium">{t.calendar.experimental}</span>
      </summary>
      <div className="pb-4">
        {connection ? (
          <>
            <p>
              {t.account.connected}{owner && <>: <bdi className="break-all">{owner}</bdi></>}
            </p>
            <p className="mt-1 text-sm text-muted">
              {connection.access === "own"
                ? t.calendar.own
                : connection.calendars.length === 1
                  ? t.calendar.single
                  : t.calendar.several(connection.calendars.length)}
            </p>
            <div className="mt-2 flex justify-between text-sm">
              <button type="button" disabled={busy} className="py-2 font-medium text-accent" onClick={() => void connect("all")}>
                {busy ? t.wait : connection.access === "own" ? t.calendar.alsoExisting : t.calendar.refresh}
              </button>
              <button type="button" className="py-2 font-medium text-alert-ink" onClick={() => void disconnect()}>
                {t.account.disconnect}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted">
              {t.calendar.note}
            </p>
            <button type="button" className="btn mt-3" disabled={busy} onClick={() => void connect("own")}>
              {busy ? t.wait : t.calendar.connectOwn}
            </button>
            <p className="mt-1.5 text-sm text-muted">{t.calendar.ownNote}</p>
            <button type="button" className="btn-outline mt-3" disabled={busy} onClick={() => void connect("all")}>
              {t.calendar.connectExisting}
            </button>
            <p className="mt-1.5 text-sm text-muted">
              {t.calendar.existingNote}
            </p>
          </>
        )}
        {isLeftAtGoogle && (
          <p role="status" className="mt-2 rounded-[9px] bg-note px-2.5 py-2 text-sm">
            {t.calendar.leftAtGoogle}{" "}
            <a
              href="https://myaccount.google.com/connections"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-accent"
            >
              {t.calendar.connections}
            </a>
          </p>
        )}
        {problem && <Alert {...problem} />}
      </div>
    </details>
  );
}
