import { useState, type ReactNode } from "react";
import { dayLabel } from "../../domain/dates";
import { daysBeforeLabel, eventWhen } from "../../domain/labels";
import type { CalendarEventItem } from "../../domain/models";
import { reminderEvents, type ReminderEvent } from "../../domain/ruleEngine";
import type { CalendarLinkPort } from "../../ports/calendarExportPort";
import { Icon } from "./Icon";

interface EventProps {
  readonly event: CalendarEventItem;
  readonly calendar: CalendarLinkPort;
}

const reminderLine = (reminders: readonly ReminderEvent[]): string =>
  `תזכורת ${reminders.map((r) => daysBeforeLabel(r.daysBefore)).join(" ו")}`;

/** For a connected calendar, where the reminders go inside the event. */
export function ReminderNote({ event }: { readonly event: CalendarEventItem }) {
  const reminders = reminderEvents(event, new Date());
  return reminders.length > 0 && <p className="mt-2.5 rounded-[9px] bg-note px-2.5 py-2 text-sm">{reminderLine(reminders)}</p>;
}

/** A link can add one event, so each reminder gets a link of its own. */
function Reminders({ event, calendar }: EventProps) {
  const [isOpen, setIsOpen] = useState(false);
  const reminders = reminderEvents(event, new Date());
  if (reminders.length === 0) return null;

  return (
    <div className="mt-2.5 rounded-[9px] bg-note px-2.5 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="py-2">{reminderLine(reminders)}</span>
        {!isOpen && (
          <button type="button" className="py-2 font-bold text-accent" onClick={() => setIsOpen(true)}>
            הוסף גם
          </button>
        )}
      </div>
      {isOpen &&
        reminders.map(({ daysBefore, event: reminder }) => (
          <a
            key={reminder.id}
            href={calendar.linkFor(reminder)}
            target="_blank"
            rel="noreferrer"
            className="flex justify-between gap-2 border-t border-line py-2.5"
          >
            <span>
              {daysBeforeLabel(daysBefore)}, {dayLabel(reminder.startDate)}
            </span>
            <span className="font-bold text-accent">הוסף ליומן</span>
          </a>
        ))}
    </div>
  );
}

/** Adding by link: no account, one event at a time. */
export function LinkActions({ event, calendar }: EventProps) {
  return (
    <>
      <Reminders event={event} calendar={calendar} />
      <a href={calendar.linkFor(event)} target="_blank" rel="noreferrer" className="btn-outline mt-2.5">
        הוסף ליומן
      </a>
    </>
  );
}

export interface EventCardProps {
  readonly event: CalendarEventItem;
  readonly onEdit: () => void;
  /** How the event gets into a calendar. */
  readonly children: ReactNode;
}

export function EventCard({ event, onEdit, children }: EventCardProps) {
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
      {children}
    </article>
  );
}
