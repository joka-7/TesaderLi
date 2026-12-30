import { isConfigReady, loadConfig, loadExternalChatFavorite } from "modeldispatcher-browser-agent";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { dispatcherExtractor } from "./adapters/dispatcherExtractor";
import { driveCloud } from "./adapters/driveCloud";
import { googleCalendarAccount } from "./adapters/googleCalendarAccount";
import { googleCalLink } from "./adapters/googleCalLink";
import { icsExporter } from "./adapters/icsExporter";
import { localStorageRepo } from "./adapters/localStorageRepo";
import { shouldOffer } from "./domain/guide";
import { watchForNewVersion } from "./pwa/newVersion";
import { takeShared, type SharedInput } from "./pwa/shareInbox";
import { App } from "./ui/App";
import { CrashScreen } from "./ui/components/CrashScreen";
import { watchInstall } from "./ui/install";
import { showLanguage } from "./ui/language";
import { pushScreen } from "./ui/screens";
import { showTheme } from "./ui/theme";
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

watchInstall();

const storage = localStorageRepo();
const { theme, language } = storage.load().settings;
showTheme(theme);
showLanguage(language);

const initialDraft = await readShare();

/** Made once. Where that can't be remembered it isn't made, or it would come back at every visit. */
function offerGuide(isAiReady: boolean): boolean {
  const progress = storage.loadGuide();
  const cameForSomething = initialDraft !== undefined || window.history.state !== null;
  if (!shouldOffer({ data: storage.load(), progress, isAiReady, cameForSomething })) return false;
  try {
    storage.saveGuide({ ...progress, isOffered: true });
    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}

const isAiReady = isConfigReady(loadConfig()) || loadExternalChatFavorite() !== null;
const isGuideOffered = offerGuide(isAiReady);
if (!isGuideOffered && !isAiReady && window.history.state === null) pushScreen({ name: "setup" });

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
const cloud = googleClientId ? driveCloud({ clientId: googleClientId }) : null;
const hasCalendar = googleClientId && import.meta.env.VITE_GOOGLE_CALENDAR?.trim() === "1";
const calendarAccount = hasCalendar
  ? googleCalendarAccount({
      clientId: googleClientId,
      connection: () => storage.loadConnection(),
    })
  : null;

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");

createRoot(root).render(
  <StrictMode>
    <CrashScreen load={storage.load}>
      <App
        extractor={dispatcherExtractor()}
        storage={storage}
        calendarLink={googleCalLink}
        calendarFile={icsExporter}
        cloud={cloud}
        calendarAccount={calendarAccount}
        isGuideOffered={isGuideOffered}
        {...(import.meta.env.PROD && "serviceWorker" in navigator ? { watchForNewVersion } : {})}
        {...(initialDraft ? { initialDraft } : {})}
      />
    </CrashScreen>
  </StrictMode>,
);
