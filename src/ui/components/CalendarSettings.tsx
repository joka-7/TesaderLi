import { useState } from "react";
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

  async function connect(): Promise<void> {
    setBusy(true);
    setProblem(null);
    setIsLeftAtGoogle(false);
    try {
      await account.connect();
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
      className="card mt-5 py-0"
      onToggle={(event) => {
        // A failure shows up at the tap that needs Google, with a line that explains it.
        if (event.currentTarget.open) account.port.prepare().catch(() => undefined);
      }}
    >
      <summary className="cursor-pointer py-3.5 font-bold">
        חיבור ליומן Google <span className="ms-1 rounded-full bg-note px-2 py-0.5 text-xs font-medium">ניסיוני</span>
      </summary>
      <div className="pb-4">
        {connection ? (
          <>
            <p>
              מחובר{owner && <>: <bdi className="break-all">{owner}</bdi></>}
            </p>
            <p className="mt-1 text-sm text-muted">
              {connection.calendars.length === 1
                ? "אירועים ייכנסו ליומן אחד, עם התזכורות."
                : `אפשר לבחור על כל אירוע לאיזה מ-${connection.calendars.length} היומנים להוסיף אותו, עם התזכורות.`}
            </p>
            <div className="mt-2 flex justify-between text-sm">
              <button type="button" disabled={busy} className="py-2 font-medium text-accent" onClick={() => void connect()}>
                {busy ? "רגע…" : "רענון רשימת היומנים"}
              </button>
              <button type="button" className="py-2 font-medium text-alert-ink" onClick={() => void disconnect()}>
                ניתוק
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-muted">
              אחרי התחברות אפשר לבחור לאיזה יומן להוסיף, ולהוסיף הכול בלחיצה אחת. כרגע זה פתוח רק למי שנרשם אצלנו כבודק.
              בלי להתחבר, "הוסף ליומן" ממשיך לעבוד כרגיל.
            </p>
            <button type="button" className="btn mt-3" disabled={busy} onClick={() => void connect()}>
              {busy ? "רגע…" : "התחבר ליומן Google"}
            </button>
            <p className="mt-2 text-sm text-muted">
              האפליקציה תבקש לראות את רשימת היומנים ולערוך אירועים. היא רק מוסיפה אירועים שבחרת, ולא קוראת אירועים קיימים.
            </p>
          </>
        )}
        {isLeftAtGoogle && (
          <p role="status" className="mt-2 rounded-[9px] bg-note px-2.5 py-2 text-sm">
            נותק כאן. כדי לבטל את ההרשאה גם אצל Google:{" "}
            <a
              href="https://myaccount.google.com/connections"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-accent"
            >
              האפליקציות המחוברות לחשבון
            </a>
          </p>
        )}
        {problem && <Alert {...problem} />}
      </div>
    </details>
  );
}
