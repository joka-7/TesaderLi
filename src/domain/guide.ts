/** The short guide: its lessons, and the made-up messages they are tried on. Nothing here is ever stored. */

import { t } from "../i18n";
import type { AppData } from "./appData";
import { addDays, dayLabel, weekdayOf } from "./dates";
import type { Child, SavedBundle } from "./models";
import { applyRules } from "./ruleEngine";

/** In the order of the list. */
export const LESSON_IDS = ["basics", "share", "ai", "words", "family", "reminders"] as const;
export type LessonId = (typeof LESSON_IDS)[number];

/** What this device remembers of the guide. */
export interface GuideProgress {
  /** The offer of the first visit was made, whatever the answer. */
  readonly isOffered: boolean;
  readonly tried: readonly LessonId[];
}

export const NEW_GUIDE: GuideProgress = { isOffered: false, tried: [] };

/** A control the guide points at: the element whose `data-guide` is this. */
export type GuideTarget = "sort" | "calendar" | "tasks" | "shopping" | "family" | "reminders";

export interface GuideStep {
  readonly text: string;
  readonly target: GuideTarget;
  /** `press`: over once the control was used. `look`: over at the button that says so, and the control can be tried. */
  readonly kind: "press" | "look";
}

export type GuideAction = "ai" | "settings" | "install";

export interface Lesson {
  readonly name: string;
  /** What stands in the message box. Left out where the lesson opens on what was already found. */
  readonly message?: string;
  readonly found: SavedBundle;
  readonly family: readonly Child[];
  readonly steps: readonly GuideStep[];
  /** Said once the steps are over; for a lesson with none, all of it. */
  readonly end: string;
  readonly action?: { readonly label: string; readonly does: GuideAction };
}

export interface GuideDevice {
  /** `YYYY-MM-DD` in Israel. */
  readonly today: string;
  /** iPhones and iPads don't let WhatsApp share into a web app. */
  readonly isApple: boolean;
  readonly install: "installed" | "offered" | "by-hand";
  readonly isAiReady: boolean;
}

const SUNDAY = 0;
/** So that the exam's first reminder, three days before it, is still ahead. */
const DAYS_AHEAD = 4;

function nextSunday(today: string): string {
  let date = addDays(today, DAYS_AHEAD);
  while (weekdayOf(date) !== SUNDAY) date = addDays(date, 1);
  return date;
}

const EMPTY = { events: [], tasks: [], contacts: [], shopping: [], skipped: 0 };

function examBundle(date: string): SavedBundle {
  const { sample } = t.guide;
  return applyRules({
    ...EMPTY,
    id: "guide-exam",
    createdAt: `${date}T00:00:00.000Z`,
    title: sample.bundle,
    events: [
      {
        id: "exam",
        title: sample.exam,
        category: "exam",
        startDate: date,
        endDate: date,
        isAllDay: true,
        notes: sample.material,
        reminders: [],
      },
    ],
    tasks: sample.equipment.map((title) => ({
      id: title,
      title,
      category: "equipment",
      eventId: "exam",
      completed: false,
    })),
  });
}

function shoppingBundle(today: string): SavedBundle {
  const { sample } = t.guide;
  return {
    ...EMPTY,
    id: "guide-shopping",
    createdAt: `${today}T00:00:00.000Z`,
    title: sample.shopping,
    shopping: [
      { id: "tomatoes", name: sample.tomatoes, amount: 1, unit: sample.kilo, department: "produce", price: 7, bought: false },
      { id: "bread", name: sample.bread, amount: 2, department: "bakery", price: 8, bought: false },
      { id: "milk", name: sample.milk, amount: 3, department: "dairy", price: 7, bought: false },
    ],
  };
}

const sampleFamily = (): readonly Child[] =>
  t.guide.sample.children.map((name, index) => ({ id: `guide-${index + 1}`, name }));

const activate = (): NonNullable<Lesson["action"]> => ({ label: t.guide.activate, does: "ai" });

function shareLesson({ isApple, install }: GuideDevice): Pick<Lesson, "name" | "end" | "action"> {
  const { share } = t.guide;
  if (isApple) return { name: share.appleName, end: share.apple };
  if (install === "installed") return { name: share.name, end: share.installed };
  if (install === "by-hand") return { name: share.name, end: share.byHand };
  return { name: share.name, end: share.offered, action: { label: t.preferences.installAction, does: "install" } };
}

export function lessonFor(id: LessonId, device: GuideDevice): Lesson {
  const { today, isAiReady } = device;
  const date = nextSunday(today);
  const { basics, ai, words, family, reminders, sample } = t.guide;
  const exam = { found: examBundle(date), family: [] };
  switch (id) {
    case "basics":
      return {
        ...exam,
        name: basics.name,
        message: sample.message(dayLabel(date)),
        steps: [
          { kind: "press", target: "sort", text: basics.sort },
          { kind: "look", target: "calendar", text: basics.calendar },
          { kind: "press", target: "tasks", text: basics.tasks },
        ],
        ...(isAiReady ? { end: basics.end } : { end: basics.endWithoutAi, action: activate() }),
      };
    case "share":
      return { ...exam, ...shareLesson(device), message: "", steps: [] };
    case "ai":
      return {
        ...exam,
        name: ai.name,
        message: "",
        steps: [],
        end: ai.end,
        action: activate(),
      };
    case "words":
      return {
        name: words.name,
        message: sample.shoppingMessage,
        found: shoppingBundle(today),
        family: [],
        steps: [
          { kind: "press", target: "sort", text: words.sort },
          { kind: "look", target: "shopping", text: words.shopping },
        ],
        end: words.end,
      };
    case "family":
      return {
        found: exam.found,
        name: family.name,
        family: sampleFamily(),
        steps: [{ kind: "press", target: "family", text: family.choose }],
        end: family.end,
        action: { label: family.action, does: "settings" },
      };
    case "reminders":
      return {
        ...exam,
        name: reminders.name,
        steps: [
          { kind: "press", target: "reminders", text: reminders.open },
          { kind: "look", target: "reminders", text: reminders.try },
        ],
        end: reminders.end,
        action: { label: reminders.action, does: "settings" },
      };
  }
}

export interface Visit {
  readonly data: AppData;
  readonly progress: GuideProgress;
  readonly isAiReady: boolean;
  /** Something was shared into the app, or it was opened on another screen. */
  readonly cameForSomething: boolean;
}

/** Only for someone who is really new: whoever uses the app already isn't interrupted. */
export function shouldOffer({ data, progress, isAiReady, cameForSomething }: Visit): boolean {
  const isUnused =
    data.bundles.length === 0 && data.children.length === 0 && Object.keys(data.settings).length === 0;
  return isUnused && !progress.isOffered && !isAiReady && !cameForSomething;
}

export function withTried(progress: GuideProgress, id: LessonId): GuideProgress {
  return progress.tried.includes(id) ? progress : { ...progress, tried: [...progress.tried, id] };
}

/** What was stored, or a fresh start for anything that isn't it. */
export function readProgress(value: unknown): GuideProgress {
  if (typeof value !== "object" || value === null) return NEW_GUIDE;
  const { isOffered, tried } = value as Record<string, unknown>;
  return {
    isOffered: isOffered === true,
    tried: Array.isArray(tried) ? LESSON_IDS.filter((id) => tried.includes(id)) : [],
  };
}
