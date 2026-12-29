/** Offering to put the app on the home screen. */

import { useSyncExternalStore } from "react";

/** Chromium's own prompt; not part of TypeScript's DOM types. */
interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: "accepted" | "dismissed" }>;
}

export type InstallState = "installed" | "offered" | "by-hand";

let offer: InstallPrompt | null = null;
let isInstalled = false;
const listeners = new Set<() => void>();

function update(next: { readonly offer: InstallPrompt | null; readonly isInstalled?: boolean }): void {
  offer = next.offer;
  isInstalled ||= next.isInstalled ?? false;
  for (const listener of listeners) listener();
}

/** Chromium makes its offer once, early on, so listen from the start. */
export function watchInstall(): void {
  isInstalled = window.matchMedia("(display-mode: standalone)").matches;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    update({ offer: event as InstallPrompt });
  });
  window.addEventListener("appinstalled", () => update({ offer: null, isInstalled: true }));
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => (isInstalled ? "installed" : offer ? "offered" : "by-hand"),
  );
}

export async function install(): Promise<void> {
  const prompt = offer;
  if (!prompt) return;
  await prompt.prompt();
  const { outcome } = await prompt.userChoice;
  update({ offer: null, isInstalled: outcome === "accepted" }); // an offer works once
}
