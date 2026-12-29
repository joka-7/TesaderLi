import { useState } from "react";
import { t } from "../../i18n";
import type { CloudSync } from "../useCloudSync";
import { Alert } from "./Alert";

function statusOf({ needsSignIn, isBehind, syncedAt }: CloudSync): string {
  if (needsSignIn) return t.drive.expired;
  if (isBehind) return t.drive.behind;
  const time = syncedAt?.toLocaleTimeString(t.locale, { hour: "2-digit", minute: "2-digit" });
  return time ? t.drive.syncedAt(time) : t.drive.connected;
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
      <summary className="cursor-pointer py-3.5 text-base font-bold">{t.drive.title}</summary>
      <div className="pb-3">
        {isOn ? (
          <p>
            {email && (
              <>
                {t.account.connected}: <bdi className="break-all">{email}</bdi>
                <br />
              </>
            )}
            <span className="text-sm text-muted">{statusOf(cloud)}</span>
          </p>
        ) : (
          <p className="text-sm text-muted">
            {t.drive.note}
          </p>
        )}
        <button type="button" className={`${isOn ? "btn-outline" : "btn"} mt-3`} disabled={isBusy} onClick={() => void cloud.sync()}>
          {isBusy ? t.wait : !isOn ? t.drive.connect : email ? t.drive.syncNow : t.drive.signInAndSync}
        </button>
        {isOn && (
          <div className="mt-1 flex justify-between text-sm">
            <button type="button" disabled={isBusy} className="py-2 font-medium text-accent" onClick={() => void cloud.disconnect()}>
              {t.account.disconnect}
            </button>
            {email && !isErasing && (
              <button type="button" disabled={isBusy} className="py-2 font-medium text-alert-ink" onClick={() => setIsErasing(true)}>
                {t.drive.erase}
              </button>
            )}
          </div>
        )}
        {isOn && email && isErasing && (
          <div className="mt-1 rounded-[9px] bg-alert px-3 py-2 text-alert-ink">
            <p>{t.drive.eraseQuestion}</p>
            <div className="mt-1 flex gap-6 font-bold">
              <button
                type="button"
                className="py-2"
                onClick={() => {
                  setIsErasing(false);
                  void cloud.erase();
                }}
              >
                {t.drive.erase}
              </button>
              <button type="button" className="py-2" onClick={() => setIsErasing(false)}>
                {t.cancel}
              </button>
            </div>
          </div>
        )}
        {problem && <Alert {...problem} />}
      </div>
    </details>
  );
}
