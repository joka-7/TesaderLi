import { useState } from "react";
import { t } from "../../i18n";

export interface DeleteDataProps {
  /** What is in Drive isn't touched by this, and comes back when connecting again. */
  readonly isSynced: boolean;
  readonly onDelete: () => void;
}

export function DeleteData({ isSynced, onDelete }: DeleteDataProps) {
  const [isAsking, setIsAsking] = useState(false);
  if (!isAsking) {
    return (
      <button
        type="button"
        onClick={() => setIsAsking(true)}
        className="btn-outline border-alert-ink bg-transparent text-alert-ink"
      >
        {t.deletion.button}
      </button>
    );
  }
  return (
    <section role="alertdialog" aria-labelledby="delete-title" className="card border-alert-ink">
      <h2 id="delete-title" className="text-base font-bold">
        {t.deletion.question}
      </h2>
      <p className="mt-1">{t.deletion.note}</p>
      {isSynced && <p className="mt-1">{t.deletion.driveNote}</p>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={onDelete} className="btn-outline border-alert-ink text-alert-ink">
          {t.deletion.confirm}
        </button>
        <button type="button" onClick={() => setIsAsking(false)} className="btn-outline">
          {t.cancel}
        </button>
      </div>
    </section>
  );
}
