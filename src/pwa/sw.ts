/// <reference lib="webworker" />
/** Opens the app without a network, and receives what Android shares into it. */

import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { putShared, SHARE_ACTION, SHARED_URL } from "./shareInbox";

declare const self: ServiceWorkerGlobalScope & {
  readonly __WB_MANIFEST: readonly { url: string; revision: string | null }[];
};

// No skipWaiting: a new version takes over at the next launch, so it can't
// reload the page under a message that is being written.
precacheAndRoute([...self.__WB_MANIFEST]);
cleanupOutdatedCaches();

registerRoute(
  ({ url, request }) => request.method === "POST" && url.pathname === SHARE_ACTION,
  async ({ request }) => {
    await putShared(await request.formData());
    return Response.redirect(SHARED_URL, 303);
  },
  "POST",
);

// The privacy page is a file of its own, not a screen of the app.
registerRoute(new NavigationRoute(createHandlerBoundToURL("/index.html"), { denylist: [/^\/privacy\.html$/] }));
