import { useState } from "react";
import { checklistMessage, shareText, type ShareOutcome } from "../../adapters/whatsappShare";
import type { CalendarEventItem, SavedBundle } from "../../domain/models";
import type { ReminderDefaults } from "../../domain/ruleEngine";
import type { CalendarFilePort, CalendarLinkPort } from "../../ports/calendarExportPort";
import { handOver, opensFiles } from "../handOver";
import type { CalendarAccount } from "../useCalendarAccount";
import { useCalendarAdds, type UpdateBundle } from "../useCalendarAdds";
import { AccountActions } from "./AccountActions";
import { AddActions, EventCard } from "./EventCard";
import { EventForm } from "./EventForm";
import { Page } from "./Page";
import { TaskList } from "./TaskList";

type Tab = "events" | "tasks";

const SHARE_NOTES: Readonly<Record<ShareOutcome, string>> = {
  shared: "נשלח רק מה שעוד לא סומן",
  cancelled: "נשלח רק מה שעוד לא סומן",
  copied: "הרשימה הועתקה, אפשר להדביק בוואטסאפ",
  failed: "לא הצלחתי לשתף מהדפדפן הזה",
};

export interface ResultScreenProps {
  readonly bundle: SavedBundle;
  readonly unreadPages: number;
  readonly reminderDefaults: ReminderDefaults;
  readonly calendarLink: CalendarLinkPort;
  readonly calendarFile: CalendarFilePort;
  /** `null` where connecting a calendar isn't offered. */
  readonly calendarAccount: CalendarAccount | null;
  readonly onUpdate: UpdateBundle;
  readonly onBack: () => void;
}

export function ResultScreen({
  bundle,
  unreadPages,
  reminderDefaults,
  calendarLink,
  calendarFile,
  calendarAccount,
  onUpdate,
  onBack,
}: ResultScreenProps) {
  const { events, tasks } = bundle;
  const [tab, setTab] = useState<Tab>(events.length > 0 ? "events" : "tasks");
  const [editedId, setEditedId] = useState<string | null>(null);
  const [shareOutcome, setShareOutcome] = useState<ShareOutcome>("shared");
  const adds = useCalendarAdds(bundle, calendarAccount, onUpdate);

  function changeEvent(id: string, change: (event: CalendarEventItem) => CalendarEventItem | null): void {
    onUpdate((now) => ({ ...now, events: now.events.flatMap((e) => (e.id === id ? (change(e) ?? []) : e)) }));
  }

  function closeForm(id: string, next: CalendarEventItem | null): void {
    changeEvent(id, () => next);
    setEditedId(null);
  }

  function toggleTask(id: string): void {
    onUpdate((now) => ({
      ...now,
      tasks: now.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    }));
  }

  function addByFile(chosen: readonly CalendarEventItem[], name: string): void {
    const { extension, mimeType } = calendarFile;
    handOver(`${name}.${extension}`, mimeType, calendarFile.fileFor(chosen, bundle.id, new Date()));
  }

  const missing = adds ? events.filter((event) => adds.stateOf(event) !== "added") : [];
  const accountFooter = adds && (
    <>
      <button
        type="button"
        className="btn"
        disabled={adds.isBusy || missing.length === 0}
        onClick={() => void adds.add(missing)}
      >
        {adds.isBusy ? "רגע, מוסיף…" : missing.length === 0 ? "הכול ביומן" : "הוסף הכול ליומן"}
      </button>
      <button type="button" className="mt-1 w-full py-2 text-sm font-medium text-accent" onClick={() => addByFile(events, bundle.title)}>
        או כקובץ (<bdi>.ics</bdi>)
      </button>
    </>
  );
  // A Google link holds one event, so several together are a file. One event has it on its card.
  const fileFooter = events.length > 1 && (
    <>
      <button type="button" className="btn-outline" onClick={() => addByFile(events, bundle.title)}>
        הכול יחד בקובץ יומן, עם התזכורות
      </button>
      <p className="mt-1.5 text-center text-sm text-muted">
        {opensFiles() ? "נפתח ביומן של הטלפון" : "הקובץ יורד, ופותחים אותו כדי להוסיף ליומן"}
      </p>
    </>
  );
  const message = checklistMessage(bundle);
  const tasksFooter = (
    <>
      <button
        type="button"
        className="btn"
        disabled={!message}
        onClick={() => void shareText(message).then(setShareOutcome)}
      >
        שתף לוואטסאפ
      </button>
      <p role="status" className="mt-1.5 text-center text-sm text-muted">
        {message ? SHARE_NOTES[shareOutcome] : "הכול בוצע"}
      </p>
    </>
  );
  const footer = tab === "events" ? events.length > 0 && (accountFooter ?? fileFooter) : tasks.length > 0 && tasksFooter;

  const notes = [
    bundle.skipped > 0 &&
      (bundle.skipped === 1
        ? "פריט אחד חזר בלי תאריך או כותרת, ולא נכלל כאן."
        : `${bundle.skipped} פריטים חזרו בלי תאריך או כותרת, ולא נכללו כאן.`),
    unreadPages > 0 && `ה-PDF ארוך: ${unreadPages} העמודים האחרונים לא נקראו.`,
  ].filter((note) => note !== false);

  return (
    <Page title="מה מצאתי" onBack={onBack} footer={footer}>
      <div role="tablist" className="grid grid-cols-2 bg-card">
        {(
          [
            ["events", `יומן (${events.length})`],
            ["tasks", `משימות וציוד (${tasks.length})`],
          ] as const
        ).map(([name, label]) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`tab-${name}`}
            aria-selected={tab === name}
            aria-controls="tab-panel"
            onClick={() => setTab(name)}
            className={`border-b-3 py-3 ${tab === name ? "border-accent font-bold text-accent" : "border-line font-medium text-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`} className="space-y-2.5 px-4 py-3">
        {notes.map((note) => (
          <p key={note} className="rounded-[9px] bg-note px-2.5 py-2 text-sm">
            {note}
          </p>
        ))}
        {tab === "events" &&
          events.map((event) =>
            event.id === editedId ? (
              <EventForm
                key={event.id}
                event={event}
                reminderDefaults={reminderDefaults}
                onSave={(next) => closeForm(event.id, next)}
                onCancel={() => setEditedId(null)}
                onRemove={() => closeForm(event.id, null)}
              />
            ) : (
              <EventCard
                key={event.id}
                event={event}
                onEdit={() => setEditedId(event.id)}
                onRemindersChange={(reminders) => changeEvent(event.id, (now) => ({ ...now, reminders }))}
              >
                {adds ? (
                  <AccountActions event={event} adds={adds} />
                ) : (
                  <AddActions
                    event={event}
                    googleLink={calendarLink.linkFor(event)}
                    onFile={() => addByFile([event], event.title)}
                  />
                )}
              </EventCard>
            ),
          )}
        {tab === "events" && events.length === 0 && <p className="py-8 text-center text-muted">אין כאן אירועים</p>}
        {tab === "tasks" && <TaskList bundle={bundle} onToggle={toggleTask} />}
        {tab === "tasks" && tasks.length === 0 && <p className="py-8 text-center text-muted">אין כאן משימות</p>}
      </div>
    </Page>
  );
}
