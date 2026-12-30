import { useId, useState, type FormEvent } from "react";
import { editEvent, type EventEdit } from "../../domain/editEvent";
import type { CalendarEventItem, Child } from "../../domain/models";
import type { ReminderDefaults } from "../../domain/ruleEngine";
import { t } from "../../i18n";
import { ChildSelect } from "./ChildSelect";

export interface EventFormProps {
  readonly event: CalendarEventItem;
  readonly family: readonly Child[];
  /** For an event that gains or loses its hour here. */
  readonly reminderDefaults: ReminderDefaults;
  readonly onSave: (event: CalendarEventItem) => void;
  readonly onCancel: () => void;
  /** Left out while it is only being written. */
  readonly onRemove?: () => void;
}

export function EventForm({ event, family, reminderDefaults, onSave, onCancel, onRemove }: EventFormProps) {
  const id = useId();
  const [edit, setEdit] = useState<EventEdit>({
    title: event.title,
    startDate: event.startDate,
    isAllDay: event.isAllDay,
    startTime: event.startTime ?? "",
    endTime: event.endTime ?? "",
    location: event.location ?? "",
    notes: event.notes ?? "",
    childId: event.childId ?? "",
  });
  const change = (part: Partial<EventEdit>): void => setEdit((now) => ({ ...now, ...part }));

  function submit(submitted: FormEvent): void {
    submitted.preventDefault();
    onSave(editEvent(event, edit, reminderDefaults));
  }

  return (
    <form onSubmit={submit} className="card space-y-3">
      <label className="block">
        <span className="text-sm text-muted">{t.event.title}</span>
        <input className="field" required value={edit.title} onChange={(e) => change({ title: e.target.value })} />
      </label>
      <label className="block">
        <span className="text-sm text-muted">{t.event.date}</span>
        <input
          type="date"
          className="field"
          required
          value={edit.startDate}
          onChange={(e) => change({ startDate: e.target.value })}
        />
      </label>
      <div className="flex items-center gap-2">
        <input
          id={`${id}-all-day`}
          type="checkbox"
          className="size-5 accent-action"
          checked={edit.isAllDay}
          onChange={(e) => change({ isAllDay: e.target.checked })}
        />
        <label htmlFor={`${id}-all-day`}>{t.allDay}</label>
      </div>
      {!edit.isAllDay && (
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-sm text-muted">{t.event.start}</span>
            <input
              type="time"
              className="field"
              required
              value={edit.startTime}
              onChange={(e) => change({ startTime: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="text-sm text-muted">{t.event.end}</span>
            <input
              type="time"
              className="field"
              value={edit.endTime}
              onChange={(e) => change({ endTime: e.target.value })}
            />
          </label>
        </div>
      )}
      <label className="block">
        <span className="text-sm text-muted">{t.event.place}</span>
        <input className="field" value={edit.location} onChange={(e) => change({ location: e.target.value })} />
      </label>
      <label className="block">
        <span className="text-sm text-muted">{t.event.notes}</span>
        <textarea className="field" rows={2} value={edit.notes} onChange={(e) => change({ notes: e.target.value })} />
      </label>
      <ChildSelect value={edit.childId} family={family} onChange={(childId) => change({ childId })} />
      <button type="submit" className="btn">
        {t.save}
      </button>
      <div className="flex justify-between">
        <button type="button" className="py-2 font-medium text-accent" onClick={onCancel}>
          {t.cancel}
        </button>
        {onRemove && (
          <button type="button" className="py-2 font-medium text-alert-ink" onClick={onRemove}>
            {t.event.remove}
          </button>
        )}
      </div>
    </form>
  );
}
