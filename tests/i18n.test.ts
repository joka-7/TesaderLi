import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { chatQuestion, instructions } from "../src/adapters/extractionPrompt";
import { stepByLearnLink } from "../src/adapters/appLinks";
import { eventMessage } from "../src/adapters/messageLinks";
import { shoppingMessage } from "../src/adapters/shoppingMessage";
import { groupTasks, taskDetail } from "../src/domain/checklist";
import { weekdayOf } from "../src/domain/dates";
import { LESSON_IDS, lessonFor } from "../src/domain/guide";
import { eventWhen, remindersLabel } from "../src/domain/labels";
import { shekels } from "../src/domain/shopping";
import { readSettings } from "../src/domain/storedData";
import { INSTALLED_NAME, LANGUAGES, speak, t, type Texts } from "../src/i18n";
import { bundle, day, event, NOW, task, timed } from "./fixtures";

const HEBREW = /[א-ת]/;
const OTHERS = LANGUAGES.map(({ value }) => value).filter((value) => value !== "he");

/** Every text of a language with the path to it; those that take something get 2 and a word. */
function textsOf(value: unknown, path = ""): readonly (readonly [path: string, text: string])[] {
  if (typeof value === "string") return [[path, value]];
  if (typeof value === "function") {
    const make = value as (...given: unknown[]) => string;
    if (path === "reminders.all") return [[path, make(["x", "y"])]];
    if (path === "reminders.before") return [[path, (["minutes", "hours", "days"] as const).map((unit) => make(2, unit)).join()]];
    if (path === "shopping.shekels") return [[path, make("2.50")]];
    return [[path, `${make(2, 2, 2)} ${make("x", "x")}`]];
  }
  return Object.entries(value as object).flatMap(([key, inner]) => textsOf(inner, path ? `${path}.${key}` : key));
}

afterEach(() => speak());

describe("the texts", () => {
  it("start in Hebrew", () => {
    expect(t.direction).toBe("rtl");
    expect(readSettings({ theme: "dark" }).language).toBeUndefined();
  });

  it.each(OTHERS)("%s has every text, and none is left in Hebrew", (language) => {
    const hebrew: Texts = t;
    speak(language);
    const texts = textsOf(t);
    expect(texts.map(([path]) => path)).toEqual(textsOf(hebrew).map(([path]) => path));
    const isLeft = (text: string): boolean => HEBREW.test(text.replaceAll(INSTALLED_NAME, ""));
    expect(texts.filter(([, text]) => isLeft(text) || text.includes("undefined"))).toEqual([]);
    expect(texts.filter(([path, text]) => text.trim() === "" && path !== "tasks.calendarTitle.action")).toEqual([]);
  });

  it("are all in one place: no screen has words of its own", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" })
      .filter((name) => /\.tsx?$/.test(name) && !name.startsWith("i18n"))
      .filter((name) => !["LanguageSettings.tsx", "messageLinks.ts"].some((known) => name.endsWith(known)));
    const withoutComments = (name: string): string =>
      readFileSync(join("src", name), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    expect(files.filter((name) => HEBREW.test(withoutComments(name)))).toEqual([]);
  });
});

describe("dates, reminders and prices", () => {
  const reminded = event({ reminders: [day(3, "09:00"), day(1, "21:00")] });
  it.each([
    ["en", "Wednesday, 30 Dec, 17:30 to 19:00", "Reminders 3 days before at 9:00 and 1 day before at 21:00", "₪12.90"],
    ["fr", "mercredi 30 déc., 17:30 à 19:00", "Rappels 3 jours avant à 9:00 et 1 jour avant à 21:00", "12,90 ₪"],
  ] as const)("in %s", (language, when, reminders, price) => {
    speak(language);
    expect(eventWhen(timed({ endTime: "19:00" }))).toBe(when);
    expect(remindersLabel(reminded, NOW)).toBe(reminders);
    expect(shekels(12.9)).toBe(price);
  });

  it("say one and many", () => {
    speak("en");
    expect([t.reminders.before(1, "hours"), t.bundle.events(1), t.bundle.events(2)]).toEqual(["1 hour before", "1 event", "2 events"]);
    speak("fr");
    expect([t.dates.short(1, 1), t.reminders.before(1, "days"), t.bundle.tasksLeft(2)]).toEqual(["1er janv.", "1 jour avant", "2 tâches à faire"]);
  });
});

describe("what goes to other people and apps", () => {
  it("keeps the items as they are, inside words of the chosen language", () => {
    speak("en");
    const practice = timed({ title: "אימון" });
    const found = bundle({ events: [practice], tasks: [task({ title: "מים", category: "equipment", eventId: practice.id })] });
    expect(eventMessage(found, practice)).toBe("*אימון*\nWednesday, 30 Dec, 17:30\nBring: מים");
    expect(groupTasks(found)[0]?.heading).toBe("Bring to: אימון");
    expect(taskDetail(found, task({ category: "payment", dueDate: "2027-01-03", dueTime: "10:00" }))).toBe("By Sunday, 3 Jan at 10:00");
    expect(shoppingMessage([{ id: "a", name: "חלב", amount: 2, department: "dairy", bought: false }])).toBe("*Dairy and eggs*\n☐ חלב 2");
    expect(new URLSearchParams(new URL(stepByLearnLink(event())).hash.slice(1)).get("background")).toBe("For an exam on Thursday, 7 Jan 2027.");
  });
});

describe("the language of the items", () => {
  const at = { now: NOW, children: [] };

  it("is the message's own until the person asks for a translation", () => {
    for (const { value } of LANGUAGES) {
      speak(value);
      expect(instructions(at)).toContain("in the language of the message");
    }
  });

  it("is the chosen one after that, for a key and for a free chat", () => {
    for (const question of [instructions({ ...at, itemLanguage: "fr" }), chatQuestion("מבחן מחר", 0, { ...at, itemLanguage: "fr" })]) {
      expect(question).toContain('shopping "name" and "unit" in French');
      expect(question).toContain('Keep "location" and the "name" of a contact exactly');
      expect(question).not.toContain("in the language of the message");
    }
  });

  it("is remembered with the settings, and anything unreadable is left out", () => {
    expect(readSettings({ language: "fr", translateItems: true })).toEqual({ language: "fr", translateItems: true });
    expect(readSettings({ language: "xx", translateItems: "yes" })).toEqual({});
  });
});

it.each(LANGUAGES)("the guide's sample is dated and worded in $text", ({ value }) => {
  speak(value);
  const device = { today: "2026-12-29", isApple: false, install: "offered", isAiReady: false } as const;
  const { found, message } = lessonFor("basics", device);
  expect(weekdayOf(found.events[0]?.startDate ?? "")).toBe(0);
  const words = [message, ...LESSON_IDS.map((id) => lessonFor(id, device).name)].join(" ");
  expect(HEBREW.test(words)).toBe(value === "he");
});

it("never breaks a French line before a mark or inside quotes", () => {
  speak("fr");
  expect(t.home.question).toBe("Que faut-il organiser\u00a0?");
  expect(t.changes.updated("x")).toContain("«\u00a0\u2068x\u2069\u00a0»");
});
