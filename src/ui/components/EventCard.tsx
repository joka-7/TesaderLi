import { useState, type ReactNode } from "react";
import { eventWhen, remindersLabel } from "../../domain/labels";
import type { CalendarEventItem, Reminder } from "../../domain/models";
import { Icon } from "./Icon";
import { ReminderEditor } from "./ReminderEditor";

export interface FileActionsProps {
  /** Hands the event, reminders included, to the device's calendar. */
  readonly onAdd: () => void;
  readonly googleLink: string;
}

/** Adding without an account. */
export function FileActions({ onAdd, googleLink }: FileActionsProps) {
  return (
    <>
      <button type="button" onClick={onAdd} className="btn-outline mt-2.5">
        הוסף ליומן
      </button>
      <a
        href={googleLink}
        target="_blank"
        rel="noreferrer"
        className="-mb-1 block py-2 text-center text-sm font-medium text-accent"
      >
        או באתר של יומן Google, בלי תזכורות
      </a>
    </>
  );
}

interface RemindersProps {
  readonly event: CalendarEventItem;
  readonly onChange: (reminders: readonly Reminder[]) => void;
}

function Reminders({ event, onChange }: RemindersProps) {
  const [isOpen, setIsOpen] = useState(false);
  const label = remindersLabel(event, new Date());
  return (
    <div className="mt-2.5 rounded-[9px] bg-note px-2.5 text-sm">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-3 py-2 text-start"
      >
        <span>{label}</span>
        <span className="shrink-0 font-bold text-accent">{isOpen ? "סיום" : "שינוי"}</span>
      </button>
      {isOpen && (
        <div className="pb-1">
          <ReminderEditor reminders={event.reminders} kind={event.isAllDay ? "day" : "before"} onChange={onChange} />
        </div>
      )}
    </div>
  );
}

export interface EventCardProps {
  readonly event: CalendarEventItem;
  readonly onEdit: () => void;
  readonly onRemindersChange: (reminders: readonly Reminder[]) => void;
  /** How the event gets into a calendar. */
  readonly children: ReactNode;
}

export function EventCard({ event, onEdit, onRemindersChange, children }: EventCardProps) {
  const hourIsMissing = event.isAllDay && event.category !== "exam" && event.startDate === event.endDate;
  return (
    <article className="card">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-bold">{event.title}</h2>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`עריכת ${event.title}`}
          className="-m-2.5 shrink-0 p-2.5 text-muted"
        >
          <Icon name="edit" size={19} />
        </button>
      </div>
      <p>{eventWhen(event)}</p>
      {event.location && <p className="text-sm text-muted">{event.location}</p>}
      {event.notes && <p className="text-sm whitespace-pre-line text-muted">{event.notes}</p>}
      {hourIsMissing && <p className="text-sm text-muted">לא נמצאה שעה בהודעה</p>}
      <Reminders event={event} onChange={onRemindersChange} />
      {children}
    </article>
  );
}
