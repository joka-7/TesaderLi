import { afterEach, describe, expect, it, vi } from "vitest";

/** A page that only takes the script tag; `loads` decides what happens to it. */
function page(loads: ReadonlyArray<"ok" | "empty" | "fail">) {
  const oauth = { initTokenClient: vi.fn() };
  const window: { google?: unknown } = {};
  let attempt = 0;
  const append = vi.fn((script: { onload(): void; onerror(): void }) => {
    const outcome = loads[attempt++];
    if (outcome === "ok") window.google = { accounts: { oauth2: oauth } };
    queueMicrotask(() => (outcome === "fail" ? script.onerror() : script.onload()));
  });
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", { createElement: () => ({ remove: vi.fn() }), head: { append } });
  return { oauth, append };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

const load = async () => (await import("../../src/adapters/googleOAuth")).loadGoogleOAuth;

describe("Google's sign-in script", () => {
  it("is loaded once", async () => {
    const { oauth, append } = page(["ok"]);
    const loadGoogleOAuth = await load();
    expect(await loadGoogleOAuth()).toBe(oauth);
    expect(await loadGoogleOAuth()).toBe(oauth);
    expect(append).toHaveBeenCalledOnce();
  });

  it.each(["fail", "empty"] as const)("is asked for again after it %ss", async (outcome) => {
    const { oauth } = page([outcome, "ok"]);
    const loadGoogleOAuth = await load();
    await expect(loadGoogleOAuth()).rejects.toThrow();
    expect(await loadGoogleOAuth()).toBe(oauth);
  });
});
