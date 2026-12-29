import { differences } from "../../domain/eventChanges";
import type { CalendarEventItem, EventChange } from "../../domain/models";
import { plainTitle } from "../../domain/ruleEngine";
import { t } from "../../i18n";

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
        <p className="font-bold">{t.changes.updated(plainTitle(saved))}</p>
        <p>{t.changes.fixCalendar}</p>
        <button type="button" onClick={onOpenSaved} className="-mb-1 py-2 font-bold text-accent">
          {t.changes.openSaved}
        </button>
      </div>
    );
  }
  const found = event ? differences(saved, event) : [];
  const [first] = found;
  if (change.answer !== "open" || !first) return null;
  const texts = found.length === 1 ? t.changes.what[first.what] : t.changes.several;
  return (
    <section aria-label={t.changes.label} className="card border-note-line bg-note">
      <h2 className="font-bold">
        {t.changes.known(plainTitle(saved), texts.changed)}
      </h2>
      {found.map(({ what, before, after }) => (
        <p key={what}>{before ? t.changes.was(before, after) : t.changes.now(after)}</p>
      ))}
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button type="button" className="btn-outline px-2" onClick={onUpdate}>
          {texts.update}
        </button>
        <button type="button" className="btn-outline px-2" onClick={onKeepBoth}>
          {t.changes.keepBoth}
        </button>
      </div>
    </section>
  );
}
