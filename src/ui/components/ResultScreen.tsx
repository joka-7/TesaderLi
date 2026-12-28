import { useState } from "react";
import { checklistMessage, shareText, type ShareOutcome } from "../../adapters/whatsappShare";
import type { CalendarEventItem, SavedBundle } from "../../domain/models";
import type { CalendarFilePort, CalendarLinkPort } from "../../ports/calendarExportPort";
import { downloadText } from "../download";
import { EventCard } from "./EventCard";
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
  readonly calendarLink: CalendarLinkPort;
  readonly calendarFile: CalendarFilePort;
  readonly onChange: (bundle: SavedBundle) => void;
  readonly onBack: () => void;
}

export function ResultScreen({ bundle, unreadPages, calendarLink, calendarFile, onChange, onBack }: ResultScreenProps) {
  const { events, tasks } = bundle;
  const [tab, setTab] = useState<Tab>(events.length > 0 ? "events" : "tasks");
  const [editedId, setEditedId] = useState<string | null>(null);
  const [shareOutcome, setShareOutcome] = useState<ShareOutcome>("shared");

  function replaceEvent(id: string, next: CalendarEventItem | null): void {
    onChange({ ...bundle, events: events.flatMap((e) => (e.id === id ? (next ?? []) : e)) });
    setEditedId(null);
  }

  function toggleTask(id: string): void {
    onChange({ ...bundle, tasks: tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)) });
  }

  function download(): void {
    const { extension, mimeType } = calendarFile;
    downloadText(`${bundle.title}.${extension}`, mimeType, calendarFile.fileFor(events, bundle.id, new Date()));
  }

  const eventsFooter = (
    <>
      <button type="button" className="btn" onClick={download}>
        הורד הכול כקובץ (<bdi>.ics</bdi>)
      </button>
      <p className="mt-1.5 text-center text-sm text-muted">
        הקובץ כולל את כל התזכורות. ליומן Google מייבאים אותו במחשב.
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
  const footer = tab === "events" ? events.length > 0 && eventsFooter : tasks.length > 0 && tasksFooter;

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
                onSave={(next) => replaceEvent(event.id, next)}
                onCancel={() => setEditedId(null)}
                onRemove={() => replaceEvent(event.id, null)}
              />
            ) : (
              <EventCard key={event.id} event={event} calendar={calendarLink} onEdit={() => setEditedId(event.id)} />
            ),
          )}
        {tab === "events" && events.length === 0 && <p className="py-8 text-center text-muted">אין כאן אירועים</p>}
        {tab === "tasks" && <TaskList bundle={bundle} onToggle={toggleTask} />}
        {tab === "tasks" && tasks.length === 0 && <p className="py-8 text-center text-muted">אין כאן משימות</p>}
      </div>
    </Page>
  );
}
