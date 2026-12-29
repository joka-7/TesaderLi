import { describe, expect, it, vi } from "vitest";
import { googleCalendarAccount, googleEventId, toGoogleEvent } from "../../src/adapters/googleCalendarAccount";
import type { GoogleOAuth, TokenClientConfig, TokenResponse } from "../../src/adapters/googleOAuth";
import type { CalendarConnection } from "../../src/ports/calendarAccountPort";
import { before, day, event, NOW, timed } from "../fixtures";

const SCOPE = "660e4a32-d0d4-40c6-b4d0-7c62e4be7dff";
const GRANTED: TokenResponse = { access_token: "token-1", expires_in: 3600 };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

interface Setup {
  readonly answer?: (config: TokenClientConfig) => void;
  readonly replies?: readonly (Response | Error)[];
  readonly connection?: CalendarConnection;
  readonly grantsAll?: boolean;
}

function setup({ answer = (c) => c.callback(GRANTED), replies = [], connection, grantsAll = true }: Setup = {}) {
  const queue = [...replies];
  const clock = { now: 0 };
  const asked: TokenClientConfig[] = [];
  const oauth: GoogleOAuth = {
    initTokenClient: (config) => ({
      requestAccessToken() {
        asked.push(config);
        answer(config);
      },
    }),
    hasGrantedAllScopes: () => grantsAll,
    revoke: vi.fn((_token, done) => done({ successful: true })),
  };
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => {
    const reply = queue.shift() ?? json({});
    if (reply instanceof Error) throw reply;
    return reply;
  });
  const loadOAuth = vi.fn(async () => oauth);
  const account = googleCalendarAccount(
    { clientId: "client", connection: () => connection ?? null },
    { loadOAuth, fetch: fetch as unknown as typeof globalThis.fetch, now: () => clock.now },
  );
  const sent = (index: number) => {
    const [url, init] = fetch.mock.calls[index] ?? [];
    return { url, method: init?.method, body: JSON.parse(String(init?.body ?? "null")), headers: init?.headers };
  };
  return { account, asked, clock, fetch, loadOAuth, oauth, sent };
}

describe("toGoogleEvent", () => {
  it("writes a timed event in Israel time, with its reminder", () => {
    expect(toGoogleEvent(timed({ location: "אולם הפיס", reminders: [before(2, "hours")] }), NOW)).toEqual({
      summary: "אימון",
      location: "אולם הפיס",
      description: "",
      start: { dateTime: "2026-12-30T17:30:00", timeZone: "Asia/Jerusalem" },
      end: { dateTime: "2026-12-30T18:30:00", timeZone: "Asia/Jerusalem" },
      transparency: "opaque",
      reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 120 }] },
    });
  });

  it("counts an all-day event's reminders back from midnight, leaving out one on the day itself", () => {
    const exam = toGoogleEvent(event({ reminders: [day(3, "09:00"), day(1, "21:00"), day(0, "09:00")] }), NOW);
    expect(exam).toMatchObject({ start: { date: "2027-01-07" }, end: { date: "2027-01-08" }, transparency: "transparent" });
    expect(exam.reminders.overrides.map((r) => r.minutes)).toEqual([63 * 60, 3 * 60]);
  });

  it("adds no reminder the card doesn't show", () => {
    expect(toGoogleEvent(event(), NOW).reminders).toEqual({ useDefault: false, overrides: [] });
  });
});

describe("googleEventId", () => {
  it("is stable, allowed by Google, and different per event and calendar", () => {
    const id = googleEventId(SCOPE, "e1", "family@group.calendar.google.com");
    expect(id).toMatch(/^[0-9a-v]{5,1024}$/);
    expect(googleEventId(SCOPE, "e1", "family@group.calendar.google.com")).toBe(id);
    expect(new Set([id, googleEventId(SCOPE, "e2", "family@group.calendar.google.com"), googleEventId(SCOPE, "e1", "x")]).size).toBe(3);
  });
});

describe("connect", () => {
  it("lists the calendars the user can add to, under their own names", async () => {
    const { account, asked, sent } = setup({
      replies: [
        json({
          items: [
            { id: "me@example.com", summary: "me@example.com", primary: true, accessRole: "owner" },
            { id: "f", summary: "Family", summaryOverride: "משפחה", accessRole: "writer" },
            { id: "p", summary: "כדורגל", accessRole: "writerWithoutPrivateAccess" },
            { id: "h", summary: "חגים בישראל", accessRole: "reader" },
            { summary: "no id", accessRole: "owner" },
          ],
        }),
      ],
    });
    expect(await account.connect("all")).toEqual([
      { id: "me@example.com", name: "היומן הראשי", isPrimary: true },
      { id: "f", name: "משפחה", isPrimary: false },
      { id: "p", name: "כדורגל", isPrimary: false },
    ]);
    expect(asked[0]).toMatchObject({ client_id: "client", prompt: "select_account" });
    expect(asked[0]?.scope).toBe(
      "https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/calendar.events",
    );
    expect(sent(0).headers).toMatchObject({ Authorization: "Bearer token-1" });
  });

  it("doesn't ask which account again once it knows", async () => {
    const { account, asked } = setup({
      connection: {
        access: "all",
        calendars: [{ id: "me@example.com", name: "היומן הראשי", isPrimary: true }],
        lastCalendarId: "f",
      },
    });
    await account.add("f", SCOPE, event());
    expect(asked[0]).toMatchObject({ prompt: "", login_hint: "me@example.com" });
  });

  it.each([
    ["the browser blocks the window", { answer: (c) => c.error_callback({ type: "popup_failed_to_open" }) }, "popup-blocked"],
    ["the user closes the window", { answer: (c) => c.error_callback({ type: "popup_closed" }) }, "not-completed"],
    ["Google refuses", { answer: (c) => c.callback({ error: "access_denied" }) }, "not-completed"],
    ["one permission is left unticked", { grantsAll: false }, "permissions-missing"],
    ["no calendar can be written to", { replies: [json({ items: [] })] }, "refused"],
    ["the answer isn't a list", { replies: [json(null)] }, "refused"],
    ["the list is refused", { replies: [json({ error: { message: "API disabled" } }, 403)] }, "refused"],
    ["there is no network", { replies: [new TypeError("Failed to fetch")] }, "offline"],
  ] satisfies [string, Setup, string][])("explains when %s", async (_, options, code) => {
    await expect(setup(options).account.connect("all")).rejects.toMatchObject({ name: "CalendarAccountError", code });
  });

  describe("with a calendar of its own", () => {
    const OWN = "https://www.googleapis.com/auth/calendar.app.created";
    const own = [{ id: "own", name: "תסדר לי", isPrimary: false }];
    const connection: CalendarConnection = { access: "own", calendars: own, lastCalendarId: "own" };

    it("makes it once, and asks for nothing more than that", async () => {
      const { account, asked, sent } = setup({ replies: [json({ id: "own", summary: "תסדר לי" })] });
      expect(await account.connect("own")).toEqual(own);
      expect(asked.map(({ scope }) => scope)).toEqual([OWN]);
      expect(sent(0)).toMatchObject({
        url: "https://www.googleapis.com/calendar/v3/calendars",
        method: "POST",
        body: { summary: "תסדר לי", timeZone: "Asia/Jerusalem" },
      });
    });

    it("uses the one from before, or a new one when that is gone", async () => {
      const found = setup({ replies: [json({ id: "own" })] });
      expect(await found.account.connect("own", "own")).toEqual(own);
      expect(found.fetch).toHaveBeenCalledTimes(1);

      const gone = setup({ replies: [json({}, 404), json({ id: "new" })] });
      expect(await gone.account.connect("own", "own")).toEqual([{ ...own[0], id: "new" }]);
    });

    it("doesn't make a second one when Google only failed to answer", async () => {
      const { account, fetch } = setup({ replies: [json({}, 500)] });
      await expect(account.connect("own", "own")).rejects.toMatchObject({ code: "refused" });
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it("adds with the same permission, and asks again only for the other calendars", async () => {
      const { account, asked } = setup({ connection });
      await account.add("own", SCOPE, event());
      await account.add("own", SCOPE, timed({ id: "e2" }));
      await account.connect("all").catch(() => undefined);
      expect(asked.map(({ scope, prompt }) => [scope === OWN, prompt])).toEqual([[true, ""], [false, "select_account"]]);
    });
  });

  it("explains when Google's script can't be loaded, and tries again next time", async () => {
    const { account, loadOAuth } = setup();
    loadOAuth.mockRejectedValueOnce(new Error("offline"));
    await expect(account.prepare()).rejects.toMatchObject({ code: "offline" });
    await expect(account.prepare()).resolves.toBeUndefined();
  });
});

describe("add", () => {
  it("opens Google's window within the tap itself", async () => {
    const { account, asked } = setup();
    await account.prepare();
    const adding = account.add("f", SCOPE, event());
    expect(asked).toHaveLength(1); // before anything was awaited
    await adding;
  });

  it("asks once for many events, and again when the token has run out", async () => {
    const { account, asked, clock } = setup();
    await account.add("f", SCOPE, event());
    await account.add("f", SCOPE, timed({ id: "e2" }));
    expect(asked).toHaveLength(1);
    clock.now = 3600_000;
    await account.add("f", SCOPE, timed({ id: "e3" }));
    expect(asked).toHaveLength(2);
  });

  it("puts the event in the chosen calendar", async () => {
    const { account, sent } = setup();
    await account.add("a b@group.calendar.google.com", SCOPE, event());
    expect(sent(0)).toMatchObject({
      url: "https://www.googleapis.com/calendar/v3/calendars/a%20b%40group.calendar.google.com/events",
      method: "POST",
      body: { id: googleEventId(SCOPE, "e1", "a b@group.calendar.google.com"), summary: "טיול שנתי" },
    });
  });

  it("updates the event when it is there already, clearing the hour it no longer has", async () => {
    const { account, fetch, sent } = setup({ replies: [json({ error: { message: "duplicate" } }, 409), json({})] });
    await account.add("f", SCOPE, event());
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(sent(1).url).toBe(`https://www.googleapis.com/calendar/v3/calendars/f/events/${googleEventId(SCOPE, "e1", "f")}`);
    expect(sent(1)).toMatchObject({
      method: "PATCH",
      body: { status: "confirmed", start: { date: "2027-01-07", dateTime: null, timeZone: null },
        reminders: { useDefault: false, overrides: [] },
      },
    });
  });

  it.each([
    ["a refusal, in Google's words", [json({ error: { message: "Forbidden" } }, 403)], { code: "refused", detail: "Forbidden" }],
    ["a calendar that was deleted", [json({}, 404)], { code: "calendar-gone" }],
    ["a refusal without words", [new Response("", { status: 500 })], { code: "refused", detail: "HTTP 500" }],
    [
      "a missing permission",
      [json({ error: { message: "Insufficient", errors: [{ reason: "insufficientPermissions" }] } }, 403)],
      { code: "permissions-missing" },
    ],
    ["a failed update", [json({}, 409), json({ error: { message: "Forbidden" } }, 403)], { code: "refused", detail: "Forbidden" }],
  ])("passes on %s", async (_, replies, expected) => {
    await expect(setup({ replies }).account.add("f", SCOPE, event())).rejects.toMatchObject(expected);
  });

  it("asks for a new token after Google stops accepting the old one", async () => {
    const { account, asked } = setup({ replies: [json({}, 401)] });
    await expect(account.add("f", SCOPE, event())).rejects.toMatchObject({ code: "expired" });
    await account.add("f", SCOPE, event());
    expect(asked).toHaveLength(2);
  });
});

describe("disconnect", () => {
  it("cancels the permission at Google and forgets the token", async () => {
    const { account, asked, oauth } = setup();
    await account.add("f", SCOPE, event());
    expect(await account.disconnect()).toBe(true);
    expect(oauth.revoke).toHaveBeenCalledWith("token-1", expect.any(Function));
    await account.add("f", SCOPE, event());
    expect(asked).toHaveLength(2);
  });

  it("says when it has no token to cancel with", async () => {
    expect(await setup().account.disconnect()).toBe(false);
  });
});
