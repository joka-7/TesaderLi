import { useState } from "react";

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
        מחיקת כל הנתונים
      </button>
    );
  }
  return (
    <section role="alertdialog" aria-labelledby="delete-title" className="card border-alert-ink">
      <h2 id="delete-title" className="text-base font-bold">
        למחוק את כל הנתונים מהטלפון הזה?
      </h2>
      <p className="mt-1">
        האירועים, המשימות, הקניות, אנשי הקשר, ההגדרות ומפתח ה-AI יימחקו. אי אפשר לבטל את זה, אז כדאי לשמור גיבוי קודם.
      </p>
      {isSynced && <p className="mt-1">מה שנשמר ב-Google Drive נשאר שם, ויחזור אם תתחבר שוב.</p>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={onDelete} className="btn-outline border-alert-ink text-alert-ink">
          מחיקה
        </button>
        <button type="button" onClick={() => setIsAsking(false)} className="btn-outline">
          ביטול
        </button>
      </div>
    </section>
  );
}
