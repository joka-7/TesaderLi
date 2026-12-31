/**
 * Links that open another app with something filled in. Each of them shows what
 * it got and saves nothing by itself. Everything goes in the hash, which a
 * browser doesn't send to the site.
 */

import { dayLabel, TIME_ZONE } from "../domain/dates";
import { rangeOf } from "../domain/eventRange";
import { eventWhen } from "../domain/labels";
import type { CalendarEventItem, ChecklistTaskItem, ExtractedBundle } from "../domain/models";
import { plainTitle } from "../domain/ruleEngine";
import { t } from "../i18n";

const KANDONE = "https://kan-done.vercel.app/";
const AZ_KAVANU = "https://kavanu-yahad.vercel.app/";
const STEP_BY_LEARN = "https://step-by-learn.vercel.app/";
const APP_MY_TRIP = "https://app-my-trip.vercel.app/";

/** What each app takes at most. */
export const MAX_KANDONE_TASKS = 50;
const MAX_MEETING_NAME = 80;
const MAX_MEETING_MINUTES = 1440;
const MAX_TOPIC = 200;
const MAX_BACKGROUND = 1000;
const MAX_TRIP_TEXT = 8000;

const link = (site: string, fields: Record<string, string>): string => `${site}#${new URLSearchParams(fields)}`;

/** One line, without the characters that these apps refuse in a name. */
const line = (text: string, max: number): string =>
  text.replace(/[\p{Cc}\u202A-\u202E\u2066-\u2069]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();

/** Tasks for KanDOne's list, the first {@link MAX_KANDONE_TASKS} of them. */
export function kandoneLink({ events }: ExtractedBundle, tasks: readonly ChecklistTaskItem[]): string {
  const items = tasks.slice(0, MAX_KANDONE_TASKS).map((task) => {
    const event = events.find(({ id }) => id === task.eventId);
    const due = task.dueDate ?? (task.category === "equipment" ? event?.startDate : undefined);
    return {
      name: task.title,
      ...(due ? { due } : {}),
      ...(task.dueTime ? { time: task.dueTime } : {}),
      ...(event ? { notes: plainTitle(event) } : {}),
    };
  });
  return link(KANDONE, { tasks: "1", items: JSON.stringify(items) });
}

/** A group for a meeting in Az Kavanu. Only for an event that has an hour. */
export function azKavanuLink(event: CalendarEventItem): string | undefined {
  const range = rangeOf(event);
  if (range.kind !== "timed") return undefined;
  const at = ({ date, time }: typeof range.start): string => `${date}T${time}`;
  // Both ends as if in UTC: the difference on the clock is what the person planned.
  const minutes = (Date.parse(`${at(range.end)}Z`) - Date.parse(`${at(range.start)}Z`)) / 60_000;
  return link(AZ_KAVANU, {
    meeting: "1",
    name: line(event.title, MAX_MEETING_NAME),
    start: at(range.start),
    tz: TIME_ZONE,
    dur: String(Math.min(Math.max(minutes, 1), MAX_MEETING_MINUTES)),
  });
}

/** A course towards an exam. StepByLearn has no place for its date, so that goes with the background. */
export function stepByLearnLink(exam: CalendarEventItem): string {
  const title = plainTitle(exam);
  const material = line(exam.notes ?? "", MAX_BACKGROUND);
  const topic = material ? `${material} (${title})` : title;
  const isTooLong = topic.length > MAX_TOPIC;
  const when = t.handOff.examOn(dayLabel(exam.startDate), exam.startDate.slice(0, 4));
  return link(STEP_BY_LEARN, {
    course: "1",
    topic: line(isTooLong ? title : topic, MAX_TOPIC),
    background: (isTooLong ? `${when} ${t.handOff.material(material)}` : when).slice(0, MAX_BACKGROUND),
  });
}

/** The events and tasks as a text, for a message that isn't here any more or came as a picture. */
function tripText({ title, events, tasks }: ExtractedBundle): string {
  return [
    title,
    ...events.map((event) =>
      [`${plainTitle(event)}: ${eventWhen(event)}`, event.location, event.notes].filter(Boolean).join(", "),
    ),
    ...tasks.map((task) => task.title),
  ].join("\n");
}

/** The message itself while it is still at hand, for AppMyTrip to plan from. */
export function appMyTripLink(bundle: ExtractedBundle, message: string): string {
  return link(APP_MY_TRIP, { trip: "1", text: (message || tripText(bundle)).slice(0, MAX_TRIP_TEXT) });
}

/** Where each of the other apps opens. */
export const APP_HOMES = { kandone: KANDONE, azkavanu: AZ_KAVANU, stepbylearn: STEP_BY_LEARN, appmytrip: APP_MY_TRIP } as const;
