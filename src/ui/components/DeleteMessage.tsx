import { useState } from "react";
import { t } from "../../i18n";

/** Removing a whole message, after asking. */
export function DeleteMessage({ onDelete }: { readonly onDelete: () => void }) {
  const [isAsking, setIsAsking] = useState(false);
  if (!isAsking) {
    return (
      <button type="button" onClick={() => setIsAsking(true)} className="w-full py-3 text-sm font-medium text-alert-ink">
        {t.result.deleteMessage}
      </button>
    );
  }
  return (
    <section role="alertdialog" aria-labelledby="delete-message" className="card border-alert-ink">
      <h2 id="delete-message" className="text-base font-bold">
        {t.result.deleteQuestion}
      </h2>
      <p className="mt-1 text-sm text-muted">{t.result.deleteNote}</p>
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
