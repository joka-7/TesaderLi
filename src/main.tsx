import { isConfigReady, loadConfig, loadExternalChatFavorite } from "modeldispatcher-browser-agent";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { dispatcherExtractor } from "./adapters/dispatcherExtractor";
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

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");

createRoot(root).render(
  <StrictMode>
    <App
      extractor={dispatcherExtractor()}
      storage={localStorageRepo()}
      calendarLink={googleCalLink}
      calendarFile={icsExporter}
      {...(initialDraft ? { initialDraft } : {})}
    />
  </StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch((error: unknown) => console.error(error));
}
