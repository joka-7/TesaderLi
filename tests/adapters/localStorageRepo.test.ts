import { describe, expect, it } from "vitest";
import { localStorageRepo } from "../../src/adapters/localStorageRepo";
import { EMPTY_DATA } from "../../src/domain/appData";
import { day, event, saved, task } from "../fixtures";
import { memoryStorage } from "../memoryStorage";

const fixed = (raw: string) => ({
  getItem: () => raw,
  setItem: () => undefined,
  removeItem: () => undefined,
  clear: () => undefined,
});
const at = (minute: number): string => `2026-12-28T21:${minute}:00.000Z`;

describe("localStorageRepo", () => {
  it("starts empty, and holds what was saved on the next visit", () => {
    const storage = memoryStorage();
    expect(localStorageRepo(storage).load()).toEqual(EMPTY_DATA);
    const data = { ...EMPTY_DATA, bundles: [saved("a")], children: [{ id: "n", name: "נועה" }], settings: { theme: "dark" } as const };
    localStorageRepo(storage).save(data);
    expect(localStorageRepo(storage).load()).toEqual(data);
  });

  it("keeps what another open tab saved meanwhile", () => {
    const storage = memoryStorage();
    localStorageRepo(storage).save({ ...EMPTY_DATA, bundles: [saved("a", { createdAt: at(10) })] });
    const kept = localStorageRepo(storage).save({ ...EMPTY_DATA, bundles: [saved("b", { createdAt: at(20) })] });
    expect(kept.bundles.map(({ id }) => id)).toEqual(["b", "a"]);
  });

  it("keeps the latest 200 messages", () => {
    const bundles = Array.from({ length: 202 }, (_, i) => saved(`${i}`, { createdAt: new Date(i * 1000).toISOString() }));
    const kept = localStorageRepo(memoryStorage()).save({ ...EMPTY_DATA, bundles });
    expect([kept.bundles.length, kept.bundles.at(-1)?.id]).toEqual([200, "2"]);
  });

  it("keeps the guide's progress apart from the data", () => {
    const storage = memoryStorage();
    const repo = localStorageRepo(storage);
    repo.saveGuide({ isOffered: true, tried: ["basics"] });
    expect(repo.loadGuide()).toEqual({ isOffered: true, tried: ["basics"] });
    expect(repo.load()).toEqual(EMPTY_DATA);
  });

  it("deletes everything, the AI key of the same site included", () => {
    const storage = memoryStorage();
    storage.setItem("another", "1");
    const repo = localStorageRepo(storage);
    repo.save({ ...EMPTY_DATA, bundles: [saved("a")] });
    repo.clear();
    expect([repo.load(), storage.length]).toEqual([EMPTY_DATA, 0]);
  });

  it.each(["{broken", "{}", "7", JSON.stringify({ version: 2, bundles: "x" })])("reads %s as nothing", (raw) => {
    expect(localStorageRepo(fixed(raw)).load()).toEqual(EMPTY_DATA);
  });
});

describe("what the first version of the app stored", () => {
  const first = [
    { id: "b", createdAt: at(20), title: "הודעה", events: [], tasks: [{ ...task(), completed: true }], skipped: 0 },
    {
      id: "a",
      createdAt: at(10),
      title: "הודעה",
      events: [{ ...event(), reminders: ["-P3D", "-P1D", "?"] }, { ...event({ id: "e2" }), reminders: undefined }],
      tasks: [],
      skipped: 0,
      added: [{ eventId: "e1", calendarId: "me", content: "x" }],
    },
    null,
    { id: 1 },
  ];

  function firstVersion(): Storage {
    const storage = memoryStorage();
    storage.setItem("tesaderli.bundles.1", JSON.stringify(first));
    storage.setItem("tesaderli.reminders.1", JSON.stringify({ exam: [day(2, "18:00")], timed: [] }));
    return storage;
  }

  it("is read as it was", () => {
    const { bundles, settings } = localStorageRepo(firstVersion()).load();
    expect(bundles.map(({ id }) => id)).toEqual(["b", "a"]);
    expect(bundles[0]).toMatchObject({ contacts: [], shopping: [], tasks: [{ completed: true }] });
    expect(bundles[1]?.events.map((e) => e.reminders)).toEqual([[day(3, "09:00"), day(1, "21:00")], []]);
    expect(bundles[1]?.added).toHaveLength(1);
    expect(settings.reminders).toEqual({ exam: [day(2, "18:00")], timed: [] });
  });

  it("moves to the new place at the first save, and not before", () => {
    const storage = firstVersion();
    const repo = localStorageRepo(storage);
    const before = repo.load();
    expect(storage.getItem("tesaderli.bundles.1")).not.toBeNull();
    repo.save(before);
    expect(storage.getItem("tesaderli.bundles.1")).toBeNull();
    expect(repo.load()).toEqual(before);
  });

  it("stays where it is when the new place can't be written", () => {
    const storage = firstVersion();
    const full = { ...storage, setItem: () => { throw new Error("full"); } };
    const repo = localStorageRepo({ ...full, getItem: storage.getItem, removeItem: storage.removeItem, clear: storage.clear });
    expect(() => repo.save(repo.load())).toThrow("full");
    expect(repo.load().bundles).toHaveLength(2);
  });

  it("is added to what the new version already holds", () => {
    const storage = firstVersion();
    storage.setItem("tesaderli.data", JSON.stringify({ ...EMPTY_DATA, bundles: [saved("a", { title: "חדש" })] }));
    expect(localStorageRepo(storage).load().bundles.map(({ title }) => title)).toContain("חדש");
    expect(localStorageRepo(storage).load().bundles).toHaveLength(2);
  });
});

describe("the calendar connection", () => {
  const calendars = [
    { id: "me", name: "שלי", isPrimary: true },
    { id: "f", name: "משפחה", isPrimary: false },
  ];

  it("is remembered until it is forgotten", () => {
    const repo = localStorageRepo(memoryStorage());
    expect(repo.loadConnection()).toBeNull();
    repo.saveConnection({ access: "own", calendars, lastCalendarId: "f" });
    expect(repo.loadConnection()).toEqual({ access: "own", calendars, lastCalendarId: "f" });
    repo.saveConnection(null);
    expect(repo.loadConnection()).toBeNull();
  });

  it.each([
    ["{broken", null],
    ["7", null],
    [JSON.stringify({ calendars: [{ id: 1 }], lastCalendarId: "f" }), null],
    [JSON.stringify({ calendars: [null], lastCalendarId: "f" }), null],
    [JSON.stringify({ calendars: [], lastCalendarId: "f" }), null],
    [JSON.stringify({ calendars, lastCalendarId: "gone" }), { access: "all", calendars, lastCalendarId: "me" }],
  ])("reads %s without failing", (raw, expected) => {
    expect(localStorageRepo(fixed(raw)).loadConnection()).toEqual(expected);
  });
});
