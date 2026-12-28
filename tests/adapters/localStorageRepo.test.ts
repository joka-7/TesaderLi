import { describe, expect, it } from "vitest";
import { localStorageRepo } from "../../src/adapters/localStorageRepo";
import type { SavedBundle } from "../../src/domain/models";
import { bundle, day, event, task } from "../fixtures";
import { memoryStorage } from "../memoryStorage";

const saved = (id: string, extra: Partial<SavedBundle> = {}): SavedBundle => ({
  ...bundle(),
  id,
  createdAt: "2026-12-28T21:30:00.000Z",
  ...extra,
});

describe("localStorageRepo", () => {
  it("lists the newest first and survives a new visit", () => {
    const storage = memoryStorage();
    localStorageRepo(storage).save(saved("a"));
    localStorageRepo(storage).save(saved("b"));
    expect(localStorageRepo(storage).list().map((b) => b.id)).toEqual(["b", "a"]);
  });

  it("replaces a bundle in place", () => {
    const repo = localStorageRepo(memoryStorage());
    repo.save(saved("a"));
    repo.save(saved("b"));
    repo.save(saved("a", { tasks: [task({ completed: true })] }));
    expect(repo.list().map((b) => [b.id, b.tasks.length])).toEqual([["b", 0], ["a", 1]]);
  });

  it("keeps the latest 50", () => {
    const repo = localStorageRepo(memoryStorage());
    for (let i = 0; i < 52; i++) repo.save(saved(`${i}`));
    expect(repo.list()).toHaveLength(50);
    expect(repo.list().at(-1)?.id).toBe("2");
  });

  it.each([
    ["{broken", 0],
    ["{}", 0],
    [JSON.stringify([null, { id: 1 }, saved("a")]), 1],
  ])("reads %s without failing", (raw, count) => {
    const storage = { getItem: () => raw, setItem: () => undefined, removeItem: () => undefined };
    expect(localStorageRepo(storage).list()).toHaveLength(count);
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
    repo.saveConnection({ calendars, lastCalendarId: "f" });
    expect(repo.loadConnection()).toEqual({ calendars, lastCalendarId: "f" });
    repo.saveConnection(null);
    expect(repo.loadConnection()).toBeNull();
  });

  it.each([
    ["{broken", null],
    ["7", null],
    [JSON.stringify({ calendars: [{ id: 1 }], lastCalendarId: "f" }), null],
    [JSON.stringify({ calendars: [null], lastCalendarId: "f" }), null],
    [JSON.stringify({ calendars: [], lastCalendarId: "f" }), null],
    [JSON.stringify({ calendars, lastCalendarId: "gone" }), { calendars, lastCalendarId: "me" }],
  ])("reads %s without failing", (raw, expected) => {
    const storage = { getItem: () => raw, setItem: () => undefined, removeItem: () => undefined };
    expect(localStorageRepo(storage).loadConnection()).toEqual(expected);
  });
});

describe("reminders", () => {
  it("of the first version are read as days and hours", () => {
    const storage = memoryStorage();
    const old = { ...saved("a"), events: [{ ...event(), reminders: ["-P3D", "-P1D", "?"] }, { ...event({ id: "e2" }), reminders: undefined }] };
    storage.setItem("tesaderli.bundles.1", JSON.stringify([old]));
    expect(localStorageRepo(storage).list()[0]?.events.map((e) => e.reminders)).toEqual([[day(3, "09:00"), day(1, "21:00")], []]);
  });

  it("have defaults that are remembered, an empty list included", () => {
    const repo = localStorageRepo(memoryStorage());
    expect(repo.loadReminderDefaults()).toBeNull();
    repo.saveReminderDefaults({ exam: [day(2, "18:00")], timed: [] });
    expect(repo.loadReminderDefaults()).toEqual({ exam: [day(2, "18:00")], timed: [] });
  });

  it.each(["{broken", "7", "{}"])("defaults stored as %s count as none", (raw) => {
    const storage = { getItem: () => raw, setItem: () => undefined, removeItem: () => undefined };
    expect(localStorageRepo(storage).loadReminderDefaults()).toBeNull();
  });
});
