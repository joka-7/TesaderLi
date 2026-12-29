import { describe, expect, it, vi } from "vitest";
import { watchForNewVersion } from "../../src/pwa/newVersion";

function phone({ controlled }: { controlled: boolean }) {
  const update = vi.fn(() => Promise.resolve());
  const register = vi.fn(() => Promise.resolve({ update }));
  const container = Object.assign(new EventTarget(), { controller: controlled ? {} : null, register });
  const page = Object.assign(new EventTarget(), { visibilityState: "visible" });
  const onReady = vi.fn();
  const stop = watchForNewVersion(onReady, container, page);
  return { update, register, container, page, onReady, stop };
}

describe("watchForNewVersion", () => {
  it("says so when a newer version takes over an open app", () => {
    const { container, onReady, register } = phone({ controlled: true });
    expect(register).toHaveBeenCalledWith("/sw.js");
    expect(onReady).not.toHaveBeenCalled();
    container.dispatchEvent(new Event("controllerchange"));
    expect(onReady).toHaveBeenCalledOnce();
  });

  it("stays quiet on the first visit", () => {
    const { container, onReady } = phone({ controlled: false });
    container.dispatchEvent(new Event("controllerchange"));
    expect(onReady).not.toHaveBeenCalled();
  });

  it("looks for a new version when the app is brought back, not when it is left", async () => {
    const { page, update } = phone({ controlled: true });
    page.visibilityState = "hidden";
    page.dispatchEvent(new Event("visibilitychange"));
    await Promise.resolve();
    expect(update).not.toHaveBeenCalled();
    page.visibilityState = "visible";
    page.dispatchEvent(new Event("visibilitychange"));
    await vi.waitFor(() => expect(update).toHaveBeenCalledOnce());
  });

  it("stops when asked", () => {
    const { container, onReady, stop } = phone({ controlled: true });
    stop();
    container.dispatchEvent(new Event("controllerchange"));
    expect(onReady).not.toHaveBeenCalled();
  });
});
