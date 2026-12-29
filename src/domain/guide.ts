/** The short guide: its lessons, and the made-up messages they are tried on. Nothing here is ever stored. */

import type { AppData } from "./appData";
import { addDays, dayLabel, weekdayName } from "./dates";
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
  /** `press`: over once the control was used. `look`: over at "הבנתי", and the control can be tried. */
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

const SUNDAY = "יום ראשון";
/** So that the exam's first reminder, three days before it, is still ahead. */
const DAYS_AHEAD = 4;

function nextSunday(today: string): string {
  let date = addDays(today, DAYS_AHEAD);
  while (weekdayName(date) !== SUNDAY) date = addDays(date, 1);
  return date;
}

const EMPTY = { events: [], tasks: [], contacts: [], shopping: [], skipped: 0 };

function examBundle(date: string): SavedBundle {
  return applyRules({
    ...EMPTY,
    id: "guide-exam",
    createdAt: `${date}T00:00:00.000Z`,
    title: "עדכון מהכיתה",
    events: [
      {
        id: "exam",
        title: "מבחן בחשבון",
        category: "exam",
        startDate: date,
        endDate: date,
        isAllDay: true,
        notes: "שברים",
        reminders: [],
      },
    ],
    tasks: ["מחברת", "סרגל"].map((title) => ({
      id: title,
      title,
      category: "equipment",
      eventId: "exam",
      completed: false,
    })),
  });
}

function shoppingBundle(today: string): SavedBundle {
  return {
    ...EMPTY,
    id: "guide-shopping",
    createdAt: `${today}T00:00:00.000Z`,
    title: "קניות לשבת",
    shopping: [
      { id: "tomatoes", name: "עגבניות", amount: 1, unit: 'ק"ג', department: "produce", price: 7, bought: false },
      { id: "bread", name: "לחם", amount: 2, department: "bakery", price: 8, bought: false },
      { id: "milk", name: "חלב", amount: 3, department: "dairy", price: 7, bought: false },
    ],
  };
}

const FAMILY: readonly Child[] = [
  { id: "guide-1", name: "נועה" },
  { id: "guide-2", name: "יותם" },
];

const ACTIVATE = { label: "להפעלת ה-AI", does: "ai" } as const;

function shareLesson({ isApple, install }: GuideDevice): Pick<Lesson, "name" | "end" | "action"> {
  if (isApple) {
    return {
      name: "התקנה במסך הבית",
      end: 'ב-Safari לוחצים על כפתור השיתוף, ואז על "הוסף למסך הבית". מעכשיו פותחים את "תסדר לי" משם.',
    };
  }
  const name = "שיתוף ישר מוואטסאפ";
  const how = 'בוואטסאפ: לחיצה ארוכה על ההודעה, "שיתוף", ובוחרים "תסדר לי".';
  if (install === "installed") return { name, end: `לא חייבים להעתיק. ${how}` };
  if (install === "offered") {
    return { name, end: `מתקינים פעם אחת במסך הבית. אחר כך, ${how}`, action: { label: "התקנה", does: "install" } };
  }
  return { name, end: `פעם אחת, בתפריט של הדפדפן, לוחצים "הוספה למסך הבית". אחר כך, ${how}` };
}

export function lessonFor(id: LessonId, device: GuideDevice): Lesson {
  const { today, isAiReady } = device;
  const date = nextSunday(today);
  const exam = { found: examBundle(date), family: [] };
  switch (id) {
    case "basics":
      return {
        ...exam,
        name: "צעדים ראשונים",
        message: `שלום הורים, ב${dayLabel(date)} יתקיים מבחן בחשבון על שברים. נא להביא מחברת וסרגל.`,
        steps: [
          { kind: "press", target: "sort", text: 'זו הודעה לדוגמה. לחצו על "תסדר לי".' },
          {
            kind: "look",
            target: "calendar",
            text: "נמצא מבחן, עם תאריך ותזכורות. כאן מוסיפים אותו ליומן. בדוגמה לא נוסיף.",
          },
          { kind: "press", target: "tasks", text: 'נמצא גם מה להביא. לחצו על "משימות".' },
        ],
        ...(isAiReady
          ? { end: "זהו! הדוגמה לא נשמרת. עכשיו אפשר להדביק הודעה שלכם." }
          : {
              end: "זהו! הדוגמה לא נשמרת. כדי לסדר הודעות שלכם, מפעילים פעם אחת את ה-AI.",
              action: ACTIVATE,
            }),
      };
    case "share":
      return { ...exam, ...shareLesson(device), message: "", steps: [] };
    case "ai":
      return {
        ...exam,
        name: "הפעלת ה-AI, עם מפתח או בלי",
        message: "",
        steps: [],
        end: "ה-AI הוא שקורא את ההודעות. מפעילים אותו פעם אחת: עם מפתח אישי, או בלי מפתח דרך צ'אט חינמי.",
        action: ACTIVATE,
      };
    case "words":
      return {
        name: "קניות ומשימות במילים שלך",
        message: "לקנות לשבת קילו עגבניות, 2 לחם ו-3 חלב",
        found: shoppingBundle(today),
        family: [],
        steps: [
          { kind: "press", target: "sort", text: 'לא חייבים הודעה. כותבים מה צריך, ולוחצים על "תסדר לי".' },
          {
            kind: "look",
            target: "shopping",
            text: "הרשימה מסודרת לפי מחלקות, עם מחיר משוער. נסו לסמן מוצר שקניתם.",
          },
        ],
        end: "זהו! הדוגמה לא נשמרת. אותו דבר עובד גם עם משימות.",
      };
    case "family":
      return {
        found: exam.found,
        name: "תג לכל ילד",
        family: FAMILY,
        steps: [{ kind: "press", target: "family", text: "שני ילדים לדוגמה. לחצו על מי שההודעה עליו." }],
        end: "זהו! השם מופיע עכשיו על האירוע ועל המשימות. את השמות שלכם מוסיפים בהגדרות.",
        action: { label: "להוספת שמות", does: "settings" },
      };
    case "reminders":
      return {
        ...exam,
        name: "תזכורות",
        steps: [
          { kind: "press", target: "reminders", text: 'האירוע מגיע עם תזכורות מוכנות. לחצו על "שינוי".' },
          { kind: "look", target: "reminders", text: "בוחרים יום ושעה, ואפשר להוסיף עוד תזכורת. נסו." },
        ],
        end: "זהו! השעות הקבועות, לכל האירועים, נמצאות בהגדרות.",
        action: { label: "להגדרות", does: "settings" },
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
