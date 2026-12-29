import { expect, it, vi } from "vitest";

vi.mock("workbox-precaching", () => ({
  cleanupOutdatedCaches: vi.fn(),
  createHandlerBoundToURL: vi.fn(),
  precacheAndRoute: vi.fn(),
}));
vi.mock("workbox-routing", () => ({ NavigationRoute: vi.fn(), registerRoute: vi.fn() }));

it("a new service worker takes over without waiting for the app to be closed", async () => {
  const skipWaiting = vi.fn(() => Promise.resolve());
  vi.stubGlobal("self", { __WB_MANIFEST: [], skipWaiting });
  // Not a literal path: the worker is type-checked apart from the page (tsconfig.sw.json).
  const worker: string = "../../src/pwa/sw.ts";
  await import(worker);
  expect(skipWaiting).toHaveBeenCalledOnce();
});
