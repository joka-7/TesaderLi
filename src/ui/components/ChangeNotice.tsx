import { differences, type Difference } from "../../domain/eventChanges";
import type { CalendarEventItem, EventChange } from "../../domain/models";
import { plainTitle } from "../../domain/ruleEngine";

const TEXTS: Readonly<Record<Difference["what"], { readonly changed: string; readonly update: string }>> = {
  date: { changed: "והתאריך השתנה", update: "עדכון התאריך" },
  time: { changed: "והשעה השתנתה", update: "עדכון השעה" },
  place: { changed: "והמקום השתנה", update: "עדכון המקום" },
};

export interface ChangeNoticeProps {
  readonly change: EventChange;
  /** The event as it was saved; `undefined` once it was removed. */
  readonly saved: CalendarEventItem | undefined;
  /** The event in this message; `undefined` once the saved one took it over. */
  readonly event: CalendarEventItem | undefined;
  readonly onUpdate: () => void;
  readonly onKeepBoth: () => void;
  readonly onOpenSaved: () => void;
}

/** A new message seems to change a saved event: offer to update it. */
export function ChangeNotice({ change, saved, event, onUpdate, onKeepBoth, onOpenSaved }: ChangeNoticeProps) {
  if (!saved) return null;
  if (change.answer === "updated") {
    return (
      <div role="status" className="card border-note-line bg-note">
        <p className="font-bold">"{plainTitle(saved)}" עודכן כאן.</p>
        <p>אם הוא כבר ביומן שלך, צריך לתקן אותו שם.</p>
        <button type="button" onClick={onOpenSaved} className="-mb-1 py-2 font-bold text-accent">
          לאירוע המעודכן
        </button>
      </div>
    );
  }
  const found = event ? differences(saved, event) : [];
  const [first] = found;
  if (change.answer !== "open" || !first) return null;
  const isOne = found.length === 1;
  return (
    <section aria-label="שינוי באירוע שמור" className="card border-note-line bg-note">
      <h2 className="font-bold">
        "{plainTitle(saved)}" כבר נמצא אצלך, {isOne ? TEXTS[first.what].changed : "והפרטים השתנו"}
      </h2>
      {found.map(({ what, before, after }) => (
        <p key={what}>{before ? `היה ${before}, ועכשיו ${after}.` : `עכשיו ${after}.`}</p>
      ))}
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button type="button" className="btn-outline px-2" onClick={onUpdate}>
          {isOne ? TEXTS[first.what].update : "עדכון הפרטים"}
        </button>
        <button type="button" className="btn-outline px-2" onClick={onKeepBoth}>
          להשאיר את שניהם
        </button>
      </div>
    </section>
  );
}
