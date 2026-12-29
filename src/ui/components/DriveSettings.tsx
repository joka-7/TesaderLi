import { useState } from "react";
import type { CloudSync } from "../useCloudSync";
import { Alert } from "./Alert";

function statusOf({ needsSignIn, isBehind, syncedAt }: CloudSync): string {
  if (needsSignIn) return "ההתחברות פגה. מה שמשתנה נשמר בטלפון, ויסונכרן אחרי לחיצה.";
  if (isBehind) return "יש שינויים שעוד לא סונכרנו.";
  const time = syncedAt?.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" });
  return time ? `סונכרן ב-${time}.` : "מחובר.";
}

/** Folded until asked for: nothing is loaded from Google before it is opened. */
export function DriveSettings({ cloud }: { readonly cloud: CloudSync }) {
  const { email, isOn, isBusy, problem } = cloud;
  const [isOpen, setIsOpen] = useState(isOn);
  const [isErasing, setIsErasing] = useState(false);
  return (
    <details
      className="card py-0"
      open={isOpen}
      onToggle={(event) => {
        setIsOpen(event.currentTarget.open);
        if (event.currentTarget.open) cloud.prepare();
      }}
    >
      <summary className="cursor-pointer py-3.5 text-base font-bold">סנכרון עם Google Drive</summary>
      <div className="pb-3">
        {isOn ? (
          <p>
            {email && (
              <>
                מחובר: <bdi className="break-all">{email}</bdi>
                <br />
              </>
            )}
            <span className="text-sm text-muted">{statusOf(cloud)}</span>
          </p>
        ) : (
          <p className="text-sm text-muted">
            מה ששמור כאן יופיע גם בטלפון ובמחשב האחרים שלך, ולא ילך לאיבוד. זה נשמר בתיקייה נסתרת ב-Drive שלך, והאפליקציה לא
            רואה את שאר הקבצים. מפתח ה-AI לא מסונכרן.
          </p>
        )}
        <button type="button" className={`${isOn ? "btn-outline" : "btn"} mt-3`} disabled={isBusy} onClick={() => void cloud.sync()}>
          {isBusy ? "רגע…" : !isOn ? "חיבור ל-Google Drive" : email ? "סנכרון עכשיו" : "התחברות וסנכרון"}
        </button>
        {isOn && (
          <div className="mt-1 flex justify-between text-sm">
            <button type="button" disabled={isBusy} className="py-2 font-medium text-accent" onClick={() => void cloud.disconnect()}>
              ניתוק
            </button>
            {email && !isErasing && (
              <button type="button" disabled={isBusy} className="py-2 font-medium text-alert-ink" onClick={() => setIsErasing(true)}>
                מחיקה מ-Drive
              </button>
            )}
          </div>
        )}
        {isOn && email && isErasing && (
          <div className="mt-1 rounded-[9px] bg-alert px-3 py-2 text-alert-ink">
            <p>למחוק מ-Drive את מה שהאפליקציה שמרה שם, ולהתנתק? מה שבטלפון הזה נשאר, ומכשיר אחר שעדיין מחובר ישמור שם שוב.</p>
            <div className="mt-1 flex gap-6 font-bold">
              <button
                type="button"
                className="py-2"
                onClick={() => {
                  setIsErasing(false);
                  void cloud.erase();
                }}
              >
                מחיקה מ-Drive
              </button>
              <button type="button" className="py-2" onClick={() => setIsErasing(false)}>
                ביטול
              </button>
            </div>
          </div>
        )}
        {problem && <Alert {...problem} />}
      </div>
    </details>
  );
}
