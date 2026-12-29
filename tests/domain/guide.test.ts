import { describe, expect, it } from "vitest";
import { EMPTY_DATA } from "../../src/domain/appData";
import { weekdayName } from "../../src/domain/dates";
import {
  LESSON_IDS,
  lessonFor,
  NEW_GUIDE,
  readProgress,
  shouldOffer,
  withTried,
  type GuideDevice,
  type Visit,
} from "../../src/domain/guide";
import { upcomingReminders } from "../../src/domain/reminders";
import { saved } from "../fixtures";

const DEVICE: GuideDevice = { today: "2026-12-29", isApple: false, install: "by-hand", isAiReady: false };
const VISIT: Visit = { data: EMPTY_DATA, progress: NEW_GUIDE, isAiReady: false, cameForSomething: false };

describe("shouldOffer", () => {
  it("offers on a first visit", () => {
    expect(shouldOffer(VISIT)).toBe(true);
  });

  it.each<[string, Partial<Visit>]>([
    ["was offered before", { progress: { isOffered: true, tried: [] } }],
    ["set up a key or a chat", { isAiReady: true }],
    ["has a saved message", { data: { ...EMPTY_DATA, bundles: [saved("a")] } }],
    ["named a child", { data: { ...EMPTY_DATA, children: [{ id: "n", name: "נועה" }] } }],
    ["changed a setting", { data: { ...EMPTY_DATA, settings: { theme: "dark" } } }],
    ["shared something into the app", { cameForSomething: true }],
  ])("doesn't interrupt someone who %s", (_, visit) => {
    expect(shouldOffer({ ...VISIT, ...visit })).toBe(false);
  });
});

describe("lessonFor", () => {
  it("dates the sample so that its reminders are ahead, whatever the day", () => {
    for (let day = 1; day <= 28; day += 1) {
      const today = `2027-02-${`${day}`.padStart(2, "0")}`;
      const exam = lessonFor("basics", { ...DEVICE, today }).found.events[0];
      if (!exam) throw new Error("no sample event");
      expect(weekdayName(exam.startDate)).toBe("יום ראשון");
      expect(upcomingReminders(exam, new Date(`${today}T21:59:00Z`))).toHaveLength(2);
    }
  });

  it("names the same day in the message and in what was found", () => {
    const { message, found } = lessonFor("basics", DEVICE);
    expect(message).toContain("יום ראשון 3.1");
    expect(found.events[0]?.startDate).toBe("2027-01-03");
  });

  it("ends the first lesson at the AI only for someone who hasn't set it up", () => {
    expect(lessonFor("basics", DEVICE).action?.does).toBe("ai");
    expect(lessonFor("basics", { ...DEVICE, isAiReady: true }).action).toBeUndefined();
  });

  it("explains installing instead of sharing on an iPhone, where sharing isn't possible", () => {
    expect(lessonFor("share", { ...DEVICE, isApple: true })).toMatchObject({ name: "התקנה במסך הבית" });
    expect(lessonFor("share", { ...DEVICE, install: "offered" }).action?.does).toBe("install");
    expect(lessonFor("share", { ...DEVICE, install: "installed" }).action).toBeUndefined();
  });

  it("gives every lesson a name and an end", () => {
    const lessons = LESSON_IDS.map((id) => lessonFor(id, DEVICE));
    expect(new Set(lessons.map(({ name }) => name)).size).toBe(LESSON_IDS.length);
    expect(lessons.every(({ end }) => end.length > 0)).toBe(true);
  });
});

describe("progress", () => {
  it("remembers a lesson once", () => {
    const once = withTried(NEW_GUIDE, "basics");
    expect(once.tried).toEqual(["basics"]);
    expect(withTried(once, "basics")).toBe(once);
  });

  it("starts over from anything unreadable, and drops lessons that no longer exist", () => {
    expect(readProgress(null)).toEqual(NEW_GUIDE);
    expect(readProgress("x")).toEqual(NEW_GUIDE);
    expect(readProgress({ isOffered: true, tried: ["gone", "words"] })).toEqual({ isOffered: true, tried: ["words"] });
  });
});
