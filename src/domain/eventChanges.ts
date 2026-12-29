/** Notices that a new message changes an event saved from an earlier one. */

import { addDays, dayLabel, daysBetween } from "./dates";
import { normalize } from "./deduplicator";
import type { CalendarEventItem, EventChange, ExtractedBundle, FoundBundle, SavedBundle, UndatedEvent } from "./models";
import { plainTitle } from "./ruleEngine";

interface SavedEvent {
  readonly bundleId: string;
  readonly event: CalendarEventItem;
}

type Named = Pick<CalendarEventItem, "title" | "category" | "childId">;

const nameOf = ({ title }: Named): string => normalize(plainTitle({ title }));

/** "Practice" and "Basketball practice" may be one event; exams in two subjects are not. */
function isSameEvent(a: Named, b: Named): boolean {
  if (a.childId && b.childId && a.childId !== b.childId) return false;
  const [short = "", long = ""] = [nameOf(a), nameOf(b)].sort((x, y) => x.length - y.length);
  return short !== "" && (short === long || (a.category === b.category && short.length > 2 && long.includes(short)));
}

function savedLike(event: Named, saved: readonly SavedBundle[], today: string): readonly SavedEvent[] {
  return saved.flatMap((bundle) =>
    bundle.events
      .filter((candidate) => candidate.endDate >= today && isSameEvent(event, candidate))
      .map((candidate) => ({ bundleId: bundle.id, event: candidate })),
  );
}

export interface Difference {
  readonly what: "date" | "time" | "place";
  readonly before: string;
  readonly after: string;
}

/** What the new event says otherwise. Something it doesn't mention is not a change. */
export function differences(before: CalendarEventItem, after: CalendarEventItem): readonly Difference[] {
  const found: Difference[] = [];
  if (after.startDate !== before.startDate) {
    found.push({ what: "date", before: dayLabel(before.startDate), after: dayLabel(after.startDate) });
  }
  if (after.startTime && after.startTime !== before.startTime) {
    found.push({ what: "time", before: before.startTime ?? "", after: after.startTime });
  }
  if (after.location && normalize(after.location) !== normalize(before.location ?? "")) {
    found.push({ what: "place", before: before.location ?? "", after: after.location });
  }
  return found;
}

/** Give an event with no day the day of the saved event it is about; without one it can't be used. */
export function placeUndated(found: FoundBundle, saved: readonly SavedBundle[], today: string): ExtractedBundle {
  const { undated, ...bundle } = found;
  const placed = undated.flatMap((event: UndatedEvent): CalendarEventItem[] => {
    const [next] = savedLike(event, saved, today).toSorted((a, b) => a.event.startDate.localeCompare(b.event.startDate));
    return next ? [{ ...event, startDate: next.event.startDate, endDate: next.event.endDate }] : [];
  });
  const events = [...bundle.events, ...placed];
  return {
    ...bundle,
    events,
    tasks: bundle.tasks.map(({ eventId, ...task }) =>
      eventId && events.some((event) => event.id === eventId) ? { ...task, eventId } : task,
    ),
    skipped: bundle.skipped + undated.length - placed.length,
  };
}

/** For each new event, the saved one it seems to change. */
export function findChanges(
  events: readonly CalendarEventItem[],
  saved: readonly SavedBundle[],
  today: string,
): readonly EventChange[] {
  return events.flatMap((event): EventChange[] => {
    // Several of the same name in one message are a series, not a change.
    if (events.filter((other) => nameOf(other) === nameOf(event)).length > 1) return [];
    const candidates = savedLike(event, saved, today);
    if (candidates.some((candidate) => differences(candidate.event, event).length === 0)) return [];
    const distance = ({ event: { startDate } }: SavedEvent): number => Math.abs(daysBetween(startDate, event.startDate));
    const [closest] = candidates.toSorted((a, b) => distance(a) - distance(b));
    if (!closest) return [];
    return [{ eventId: event.id, savedBundleId: closest.bundleId, savedEventId: closest.event.id, answer: "open" }];
  });
}

/** The saved event with what the new one says. Its name, child and own reminders stay. */
export function updatedEvent(saved: CalendarEventItem, news: CalendarEventItem): CalendarEventItem {
  const { startTime, endTime, location = saved.location, notes } = news;
  const isMoved = startTime !== undefined && startTime !== saved.startTime;
  const { endTime: savedEnd, ...kept } = saved;
  const end = isMoved ? endTime : (endTime ?? savedEnd);
  const length = daysBetween(saved.startDate, saved.endDate);
  return {
    ...kept,
    startDate: news.startDate,
    endDate: news.endDate > news.startDate ? news.endDate : addDays(news.startDate, length),
    isAllDay: saved.isAllDay && !startTime,
    ...(startTime ? { startTime } : {}),
    ...(end ? { endTime: end } : {}),
    ...(location ? { location } : {}),
    ...(!saved.notes && notes ? { notes } : {}),
    reminders: saved.reminders.length > 0 ? saved.reminders : news.reminders,
  };
}

function answered(bundle: SavedBundle, eventId: string, answer: EventChange["answer"]): SavedBundle {
  return { ...bundle, changes: (bundle.changes ?? []).map((c) => (c.eventId === eventId ? { ...c, answer } : c)) };
}

export function keepBoth(bundles: readonly SavedBundle[], bundleId: string, eventId: string): readonly SavedBundle[] {
  return bundles.map((bundle) => (bundle.id === bundleId ? answered(bundle, eventId, "kept") : bundle));
}

/** Move the change into the saved event, so that one event is left and its calendar entry can be updated. */
export function takeChange(bundles: readonly SavedBundle[], bundleId: string, change: EventChange): readonly SavedBundle[] {
  const news = bundles.find((b) => b.id === bundleId)?.events.find((e) => e.id === change.eventId);
  if (!news) return bundles;
  return bundles.map((bundle) => {
    if (bundle.id === change.savedBundleId) {
      return { ...bundle, events: bundle.events.map((e) => (e.id === change.savedEventId ? updatedEvent(e, news) : e)) };
    }
    if (bundle.id !== bundleId) return bundle;
    return answered(
      {
        ...bundle,
        events: bundle.events.filter((e) => e !== news),
        // What it needs stays on this list, with the day it is needed.
        tasks: bundle.tasks.map(({ eventId, ...task }) =>
          eventId === news.id ? { ...task, dueDate: task.dueDate ?? news.startDate } : { ...task, ...(eventId ? { eventId } : {}) },
        ),
      },
      change.eventId,
      "updated",
    );
  });
}
