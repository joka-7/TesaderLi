import { useState, type ReactNode } from "react";
import { wazeLink } from "../../adapters/messageLinks";
import { eventWhen, remindersLabel } from "../../domain/labels";
import type { CalendarEventItem, Child, Reminder } from "../../domain/models";
import { upcomingReminders } from "../../domain/reminders";
import { t } from "../../i18n";
import { opensFiles } from "../handOver";
import { ChildTag } from "./ChildTag";
import { Icon } from "./Icon";
import { ReminderEditor } from "./ReminderEditor";

const SMALL_ACTION = "flex min-h-11 items-center";

export interface AddActionsProps {
  readonly event: CalendarEventItem;
  readonly googleLink: string;
  /** The card has nowhere else that says which reminders there are. */
  readonly namesReminders?: boolean;
  /** Hands over the event as a file, reminders included. Left out where the card offers it itself. */
  readonly onFile?: (() => void) | undefined;
}

/** Adding without an account. */
export function AddActions({ event, googleLink, namesReminders = false, onFile }: AddActionsProps) {
  const hasReminders = upcomingReminders(event, new Date()).length > 0;
  return (
    <>
      <a href={googleLink} target="_blank" rel="noreferrer" data-guide="calendar" className="btn mt-2.5">
        {t.event.addToGoogle}
      </a>
      <p className="mt-1.5 text-xs text-muted">
        {t.event.googleReminder}{" "}
        {hasReminders &&
          (namesReminders ? t.event.remindersInFile(remindersLabel(event, new Date())) : t.event.remindersInFileOnly)}
      </p>
      {onFile && (
        <button type="button" onClick={onFile} className="-mb-1 w-full py-2 text-center text-sm font-medium text-accent">
          {opensFiles() ? t.event.openFile : t.event.downloadFile}
          {hasReminders && t.event.withReminders}
        </button>
      )}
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
    <div data-guide="reminders" className="mt-2.5 rounded-[9px] bg-note px-2.5 text-sm">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-3 py-2 text-start"
      >
        <span>{label}</span>
        <span className="shrink-0 font-bold text-accent">{isOpen ? t.done : t.change}</span>
      </button>
      {isOpen && (
        <div className="pb-1">
          <ReminderEditor reminders={event.reminders} kind={event.isAllDay ? "day" : "before"} onChange={onChange} />
        </div>
      )}
    </div>
  );
}

/** A button that hands an item to another app. */
export interface AppButton {
  readonly text: string;
  readonly href: string;
}

export interface EventCardProps {
  readonly event: CalendarEventItem;
  readonly family: readonly Child[];
  /** Opens WhatsApp with the event ready to send. */
  readonly messageLink: string;
  readonly appButton?: AppButton | undefined;
  /** Hands over the event as a file, where there is no connected calendar. */
  readonly onFile?: (() => void) | undefined;
  readonly onEdit: () => void;
  readonly onRemindersChange: (reminders: readonly Reminder[]) => void;
  /** How the event gets into a calendar. */
  readonly children: ReactNode;
}

export function EventCard({ event, family, messageLink, appButton, onFile, onEdit, onRemindersChange, children }: EventCardProps) {
  const hourIsMissing = event.isAllDay && event.category !== "exam" && event.startDate === event.endDate;
  const waze = wazeLink(event);
  return (
    <article className="card" id={`item-${event.id}`}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-bold">
          <bdi>{event.title}</bdi> <ChildTag childId={event.childId} family={family} />
        </h2>
        <button
          type="button"
          onClick={onEdit}
          aria-label={t.edit(event.title)}
          className="icon-btn -m-2.5 text-muted"
        >
          <Icon name="edit" size={19} />
        </button>
      </div>
      <p className="first-letter:uppercase">{eventWhen(event)}</p>
      {event.location && (
        <p className="text-sm text-muted">
          <bdi>{event.location}</bdi>
        </p>
      )}
      {event.notes && (
        <p dir="auto" className="own-text text-sm whitespace-pre-line text-muted">
          {event.notes}
        </p>
      )}
      {hourIsMissing && <p className="text-sm text-muted">{t.event.noHour}</p>}
      <Reminders event={event} onChange={onRemindersChange} />
      {children}
      <div className="mt-2 -mb-1.5 flex flex-wrap items-center justify-between gap-x-3 border-t border-line pt-1 text-sm font-medium text-accent">
        {waze && (
          <a href={waze} target="_blank" rel="noreferrer" className={SMALL_ACTION}>
            {t.event.waze}
          </a>
        )}
        <a href={messageLink} target="_blank" rel="noreferrer" className={SMALL_ACTION}>
          {t.event.whatsapp}
        </a>
        {onFile && (
          <button type="button" onClick={onFile} className={SMALL_ACTION}>
            {t.event.file}
          </button>
        )}
        {appButton && (
          <a href={appButton.href} target="_blank" rel="noreferrer" className={SMALL_ACTION}>
            {appButton.text}
          </a>
        )}
      </div>
    </article>
  );
}
