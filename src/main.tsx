import { isConfigReady, loadConfig, loadExternalChatFavorite } from "modeldispatcher-browser-agent";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { dispatcherExtractor } from "./adapters/dispatcherExtractor";
import { googleCalendarAccount } from "./adapters/googleCalendarAccount";
import { googleCalLink } from "./adapters/googleCalLink";
import { icsExporter } from "./adapters/icsExporter";
import { localStorageRepo } from "./adapters/localStorageRepo";
import { takeShared, type SharedInput } from "./pwa/shareInbox";
import { App } from "./ui/App";
import { pushScreen } from "./ui/screens";
import "./ui/styles.css";

/** What Android shared, when the service worker sent the page here after a share. */
async function readShare(): Promise<SharedInput | undefined> {
  if (!new URLSearchParams(window.location.search).has("shared")) return undefined;
  window.history.replaceState(null, "", "/");
  try {
    return await takeShared();
  } catch (error) {
    console.error(error);
    return undefined;
  }
}

const initialDraft = await readShare();

const isFirstRun = !isConfigReady(loadConfig()) && loadExternalChatFavorite() === null;
if (isFirstRun && window.history.state === null) pushScreen({ name: "setup" });

const storage = localStorageRepo();
const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
const calendarAccount = googleClientId
  ? googleCalendarAccount({
      clientId: googleClientId,
      // A primary calendar's id is its account's address.
      loginHint: () => storage.loadConnection()?.calendars.find((calendar) => calendar.isPrimary)?.id,
    })
  : null;

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");

createRoot(root).render(
  <StrictMode>
    <App
      extractor={dispatcherExtractor()}
      storage={storage}
      calendarLink={googleCalLink}
      calendarFile={icsExporter}
      calendarAccount={calendarAccount}
      {...(initialDraft ? { initialDraft } : {})}
    />
  </StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch((error: unknown) => console.error(error));
}
