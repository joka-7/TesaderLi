import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { appMyTripLink, azKavanuLink, kandoneLink, MAX_KANDONE_TASKS, stepByLearnLink } from "../../adapters/appLinks";
import { eventMessage, whatsappTextLink } from "../../adapters/messageLinks";
import { shoppingMessage } from "../../adapters/shoppingMessage";
import { checklistMessage, shareText, type ShareOutcome } from "../../adapters/whatsappShare";
import type {
  CalendarEventItem,
  ChecklistTaskItem,
  Child,
  EventChange,
  SavedBundle,
  ShoppingItem,
} from "../../domain/models";
import { appForEvent, isTrip, openTasks, type LinkedApp } from "../../domain/linkedApps";
import type { ReminderDefaults } from "../../domain/ruleEngine";
import { taskEvent } from "../../domain/taskEvent";
import type { CalendarFilePort, CalendarLinkPort } from "../../ports/calendarExportPort";
import { t } from "../../i18n";
import { handOver, opensFiles } from "../handOver";
import type { CalendarAccount } from "../useCalendarAccount";
import { withChildName } from "../../domain/childName";
import { useCalendarAdds, type UpdateBundle } from "../useCalendarAdds";
import { AccountActions } from "./AccountActions";
import { ChangeNotice } from "./ChangeNotice";
import { ContactList } from "./ContactList";
import { DeleteMessage } from "./DeleteMessage";
import { AddActions, EventCard, type AppButton } from "./EventCard";
import { EventForm } from "./EventForm";
import { Page } from "./Page";
import { ShoppingList } from "./ShoppingList";
import { TaskList } from "./TaskList";

type Tab = "events" | "tasks" | "shopping" | "contacts";

const shareNote = (outcome: ShareOutcome): string =>
  ({
    shared: t.result.shared,
    cancelled: t.result.shared,
    copied: t.result.copied,
    failed: t.result.shareFailed,
  })[outcome];

export interface ResultScreenProps {
  readonly bundle: SavedBundle;
  /** The event or task to bring into view. */
  readonly itemId?: string | undefined;
  readonly unreadPages: number;
  /** The message itself, while it is still at hand. */
  readonly message: string;
  /** Other apps the person doesn't want buttons for. */
  readonly hiddenApps: readonly LinkedApp[];
  readonly family: readonly Child[];
  readonly reminderDefaults: ReminderDefaults;
  readonly calendarLink: CalendarLinkPort;
  readonly calendarFile: CalendarFilePort;
  /** `null` where connecting a calendar isn't offered. */
  readonly calendarAccount: CalendarAccount | null;
  readonly onUpdate: UpdateBundle;
  readonly onShoppingChange: (item: ShoppingItem) => void;
  /** The saved event that a change here is about, while it exists. */
  readonly savedEventOf: (change: EventChange) => CalendarEventItem | undefined;
  readonly onTakeChange: (change: EventChange) => void;
  readonly onKeepBoth: (change: EventChange) => void;
  readonly onOpen: (bundleId: string, itemId: string) => void;
  readonly onBack: () => void;
  /** Left out where there is nothing saved to remove, as in the guide. */
  readonly onDelete?: () => void;
  /** Called with the message as it was before something was removed from it. */
  readonly onRemoved?: (before: SavedBundle) => void;
}

export function ResultScreen({
  bundle,
  itemId,
  unreadPages,
  message,
  hiddenApps,
  family,
  reminderDefaults,
  calendarLink,
  calendarFile,
  calendarAccount,
  onUpdate,
  onShoppingChange,
  savedEventOf,
  onTakeChange,
  onKeepBoth,
  onOpen,
  onBack,
  onDelete,
  onRemoved,
}: ResultScreenProps) {
  const { events, tasks, shopping, contacts, changes = [] } = bundle;
  const [tab, setTab] = useState<Tab>(() => {
    if (tasks.some(({ id }) => id === itemId)) return "tasks";
    if (events.length > 0 || changes.length > 0) return "events";
    if (tasks.length > 0) return "tasks";
    return shopping.length > 0 ? "shopping" : "contacts";
  });
  const [editedId, setEditedId] = useState<string | null>(null);
  const [shareOutcome, setShareOutcome] = useState<ShareOutcome>("shared");
  const asEntry = (event: CalendarEventItem): CalendarEventItem => withChildName(event, family);
  const adds = useCalendarAdds(bundle, calendarAccount, onUpdate, asEntry);

  useEffect(() => {
    if (itemId) document.getElementById(`item-${itemId}`)?.scrollIntoView({ block: "center" });
  }, [itemId]);

  function changeEvent(id: string, change: (event: CalendarEventItem) => CalendarEventItem): void {
    onUpdate((now) => ({ ...now, events: now.events.map((e) => (e.id === id ? change(e) : e)) }));
  }

  function closeForm(id: string, next: CalendarEventItem): void {
    changeEvent(id, () => next);
    setEditedId(null);
  }

  function remove(list: "events" | "tasks" | "shopping", id: string): void {
    onRemoved?.(bundle);
    onUpdate((now) => ({ ...now, [list]: now[list].filter((item) => item.id !== id) }));
  }

  function changeTask(task: ChecklistTaskItem): void {
    onUpdate((now) => ({ ...now, tasks: now.tasks.map((t) => (t.id === task.id ? task : t)) }));
  }

  const isTagged = ({ childId }: CalendarEventItem | ChecklistTaskItem) => family.some(({ id }) => id === childId);

  /** One tap for a whole message, which is usually about one child. */
  function tagTheRest({ id: childId }: Child): void {
    onUpdate((now) => ({
      ...now,
      events: now.events.map((e) => (isTagged(e) ? e : { ...e, childId })),
      tasks: now.tasks.map((t) => (isTagged(t) ? t : { ...t, childId })),
    }));
  }

  function addByFile(chosen: readonly CalendarEventItem[], name: string): void {
    const { extension, mimeType } = calendarFile;
    handOver(`${name}.${extension}`, mimeType, calendarFile.fileFor(chosen.map(asEntry), bundle.id, new Date()));
  }

  function calendarActions(event: CalendarEventItem, namesReminders = false, hasOwnFile = false) {
    return adds ? (
      <AccountActions event={event} adds={adds} />
    ) : (
      <AddActions
        event={event}
        googleLink={calendarLink.linkFor(asEntry(event))}
        namesReminders={namesReminders}
        onFile={hasOwnFile ? undefined : () => addByFile([event], event.title)}
      />
    );
  }

  function appButtonOf(event: CalendarEventItem): AppButton | undefined {
    const app = appForEvent(event);
    if (!app || hiddenApps.includes(app)) return undefined;
    if (app === "stepbylearn") return { text: t.event.studyPlan, href: stepByLearnLink(event) };
    const href = azKavanuLink(event);
    return href ? { text: t.event.meeting, href } : undefined;
  }

  function taskCalendarActions(task: ChecklistTaskItem) {
    const event = taskEvent(task, reminderDefaults);
    return event && calendarActions(event, true);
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
        {adds.isBusy ? t.result.adding : missing.length === 0 ? t.result.allAdded : t.result.addAll}
      </button>
      <button type="button" className="mt-1 w-full py-2 text-sm font-medium text-accent" onClick={() => addByFile(events, bundle.title)}>
        {t.result.orFile}
      </button>
    </>
  );
  // A Google link holds one event, so several together are a file. One event has it on its card.
  const fileFooter = events.length > 1 && (
    <>
      <button type="button" className="btn-outline" onClick={() => addByFile(events, bundle.title)}>
        {t.result.allInOneFile}
      </button>
      <p className="mt-1.5 text-center text-sm text-muted">
        {opensFiles() ? t.result.fileOpens : t.result.fileDownloads}
      </p>
    </>
  );
  const checklist = checklistMessage(bundle);
  const hasKandone = !hiddenApps.includes("kandone");
  const open = openTasks(bundle);
  const tasksFooter = (
    <>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        <button
          type="button"
          className="btn px-2"
          disabled={!checklist}
          onClick={() => void shareText(checklist).then(setShareOutcome)}
        >
          {t.result.share}
        </button>
        {hasKandone && open.length > 1 && (
          <a href={kandoneLink(bundle, open)} target="_blank" rel="noreferrer" className="btn-outline min-h-12 px-2">
            {open.length > MAX_KANDONE_TASKS ? t.result.firstToKandone(MAX_KANDONE_TASKS) : t.result.allToKandone}
          </a>
        )}
      </div>
      <p role="status" className="mt-1.5 text-center text-sm text-muted">
        {checklist ? shareNote(shareOutcome) : t.bundle.allDone}
      </p>
    </>
  );
  const toBuy = shoppingMessage(shopping);
  const shoppingFooter = (
    <button type="button" className="btn" disabled={!toBuy} onClick={() => void shareText(toBuy).then(setShareOutcome)}>
      {!toBuy ? t.result.allBought : shareOutcome === "copied" ? t.result.listCopied : t.result.share}
    </button>
  );
  const footers: Readonly<Record<Tab, ReactNode>> = {
    events: events.length > 0 && (accountFooter ?? fileFooter),
    tasks: tasks.length > 0 && tasksFooter,
    shopping: shopping.length > 0 && shoppingFooter,
    contacts: null,
  };

  const tabs: readonly (readonly [name: Tab, label: string])[] = [
    ["events", t.result.events(events.length)],
    ["tasks", t.result.tasks(tasks.length)],
    ...(shopping.length > 0 ? ([["shopping", t.result.shopping(shopping.length)]] as const) : []),
    ...(contacts.length > 0 ? ([["contacts", t.result.contacts(contacts.length)]] as const) : []),
  ];
  /** Arrows move between the tabs, following the way the page runs. */
  function moveTab(event: KeyboardEvent): void {
    const forward = t.direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const back = t.direction === "rtl" ? "ArrowRight" : "ArrowLeft";
    if (event.key !== forward && event.key !== back) return;
    event.preventDefault();
    const index = tabs.findIndex(([name]) => name === tab);
    const next = tabs[(index + (event.key === forward ? 1 : -1) + tabs.length) % tabs.length];
    if (!next) return;
    setTab(next[0]);
    document.getElementById(`tab-${next[0]}`)?.focus();
  }
  const hasUntagged = ![...events, ...tasks].every(isTagged);

  const notes = [
    bundle.skipped > 0 && t.result.skipped(bundle.skipped),
    unreadPages > 0 && t.result.unreadPages(unreadPages),
  ].filter((note) => note !== false);

  return (
    <Page title={t.result.title} onBack={onBack} footer={footers[tab]}>
      <div role="tablist" onKeyDown={moveTab} className="grid auto-cols-auto grid-flow-col bg-card">
        {tabs.map(([name, label]) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`tab-${name}`}
            {...(name === "tasks" ? { "data-guide": "tasks" } : {})}
            aria-selected={tab === name}
            tabIndex={tab === name ? 0 : -1}
            aria-controls="tab-panel"
            onClick={() => {
              setTab(name);
              setShareOutcome("shared"); // what the button of another list said
            }}
            className={`border-b-3 px-1 py-3 whitespace-nowrap ${tabs.length > 3 ? "text-sm" : ""} ${tab === name ? "border-accent font-bold text-accent" : "border-line font-medium text-muted"}`}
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
        {family.length > 0 && hasUntagged && (tab === "events" || tab === "tasks") && (
          <div data-guide="family" className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">{t.result.whose}</span>
            {family.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => tagTheRest(child)}
                className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-4"
              >
                <span aria-hidden="true" className={`tag-${family.indexOf(child) % 5} rounded-full`}>
                  <span className="block size-2.5 rounded-full bg-current" />
                </span>
                {child.name}
              </button>
            ))}
          </div>
        )}
        {tab === "events" &&
          changes.map((change) => (
            <ChangeNotice
              key={change.eventId}
              change={change}
              saved={savedEventOf(change)}
              event={events.find(({ id }) => id === change.eventId)}
              onUpdate={() => onTakeChange(change)}
              onKeepBoth={() => onKeepBoth(change)}
              onOpenSaved={() => onOpen(change.savedBundleId, change.savedEventId)}
            />
          ))}
        {tab === "events" && isTrip(bundle) && !hiddenApps.includes("appmytrip") && (
          <div className="card">
            <p>{t.result.trip}</p>
            <a href={appMyTripLink(bundle, message)} target="_blank" rel="noreferrer" className="btn-outline mt-2">
              {t.result.planTrip}
            </a>
          </div>
        )}
        {tab === "events" &&
          events.map((event) =>
            event.id === editedId ? (
              <EventForm
                key={event.id}
                event={event}
                family={family}
                reminderDefaults={reminderDefaults}
                onSave={(next) => closeForm(event.id, next)}
                onCancel={() => setEditedId(null)}
                onRemove={() => {
                  setEditedId(null);
                  remove("events", event.id);
                }}
              />
            ) : (
              <EventCard
                key={event.id}
                event={event}
                family={family}
                messageLink={whatsappTextLink(
                  eventMessage(bundle, event, family.find(({ id }) => id === event.childId)?.name),
                )}
                appButton={appButtonOf(event)}
                onFile={adds ? undefined : () => addByFile([event], event.title)}
                onEdit={() => setEditedId(event.id)}
                onRemindersChange={(reminders) => changeEvent(event.id, (now) => ({ ...now, reminders }))}
              >
                {calendarActions(event, false, true)}
              </EventCard>
            ),
          )}
        {tab === "events" && events.length === 0 && !changes.some(savedEventOf) && <p className="py-8 text-center text-muted">{t.result.noEvents}</p>}
        {tab === "tasks" && (
          <TaskList
            bundle={bundle}
            family={family}
            onChange={changeTask}
            onRemove={(id) => remove("tasks", id)}
            calendarActions={taskCalendarActions}
            kandoneLink={hasKandone ? (task) => kandoneLink(bundle, [task]) : undefined}
          />
        )}
        {tab === "tasks" && tasks.length === 0 && <p className="py-8 text-center text-muted">{t.result.noTasks}</p>}
        {tab === "shopping" && (
          <ShoppingList
            items={shopping}
            onChange={onShoppingChange}
            onRemove={(id) => remove("shopping", id)}
          />
        )}
        {tab === "contacts" && <ContactList contacts={contacts} />}
        {onDelete && <DeleteMessage onDelete={onDelete} />}
      </div>
    </Page>
  );
}
