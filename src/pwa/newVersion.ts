/** Tells an app that is already open that a newer version is ready. */

/** The parts of `navigator.serviceWorker` this needs. */
export interface WorkerContainer extends EventTarget {
  readonly controller: unknown;
  register(url: string): Promise<{ update(): Promise<unknown> }>;
}

/**
 * Register the service worker, and call `onReady` once a newer one has taken
 * over: from then on, loading the page again opens the new version. An
 * installed app can stay in the phone's memory for days without loading
 * anything, so it also looks for a new version whenever it is brought back.
 * Returns a function that stops all this.
 */
export function watchForNewVersion(
  onReady: () => void,
  container: WorkerContainer = navigator.serviceWorker,
  page: EventTarget & { readonly visibilityState: string } = document,
): () => void {
  const isFirstVisit = !container.controller; // then the worker that takes over is this same version
  const ready = (): void => {
    if (!isFirstVisit) onReady();
  };
  const registration = container.register("/sw.js");
  registration.catch((error: unknown) => console.error(error));
  const look = (): void => {
    if (page.visibilityState !== "visible") return;
    registration.then((found) => found.update()).catch(() => undefined); // no network: next time
  };

  container.addEventListener("controllerchange", ready);
  page.addEventListener("visibilitychange", look);
  return () => {
    container.removeEventListener("controllerchange", ready);
    page.removeEventListener("visibilitychange", look);
  };
}
