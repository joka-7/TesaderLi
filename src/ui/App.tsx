import {
  isConfigReady,
  loadConfig,
  loadExternalChatFavorite,
  saveConfig,
  saveExternalChatFavorite,
  type AgentConfig,
  type ExternalChatProviderId,
} from "modeldispatcher-browser-agent";
import { useEffect, useRef, useState } from "react";
import { readReply } from "../adapters/dispatcherExtractor";
import { chatQuestion } from "../adapters/extractionPrompt";
import type { ExtractedBundle, SavedBundle } from "../domain/models";
import { applyRules, DEFAULT_RULES, type ReminderDefaults } from "../domain/ruleEngine";
import type { CalendarAccountPort } from "../ports/calendarAccountPort";
import type { CalendarFilePort, CalendarLinkPort } from "../ports/calendarExportPort";
import type { ExtractionInput, ExtractorPort } from "../ports/extractorPort";
import type { StoragePort } from "../ports/storagePort";
import { Alert } from "./components/Alert";
import { ChatScreen } from "./components/ChatScreen";
import { HomeScreen } from "./components/HomeScreen";
import { NewVersionBar } from "./components/NewVersionBar";
import { ResultScreen } from "./components/ResultScreen";
import { SettingsScreen } from "./components/SettingsScreen";
import { SetupScreen } from "./components/SetupScreen";
import { useScreens } from "./screens";
import { useCalendarAccount } from "./useCalendarAccount";

const EMPTY_DRAFT: ExtractionInput = { text: "", files: [] };
const NOTHING_FOUND = "לא מצאתי כאן אירועים או משימות.";

export interface AppProps {
  readonly extractor: ExtractorPort;
  readonly storage: StoragePort;
  readonly calendarLink: CalendarLinkPort;
  readonly calendarFile: CalendarFilePort;
  /** `null` when this copy of the app was built without a Google client id. */
  readonly calendarAccount: CalendarAccountPort | null;
  /** What Android shared into the app, if that is how it was opened. */
  readonly initialDraft?: ExtractionInput;
  /** Calls back when a newer version is ready to open. Returns how to stop. Left out in development. */
  readonly watchForNewVersion?: (onReady: () => void) => () => void;
}

export function App({
  extractor,
  storage,
  calendarLink,
  calendarFile,
  calendarAccount: calendarPort,
  initialDraft = EMPTY_DRAFT,
  watchForNewVersion,
}: AppProps) {
  const { screen, open, goHome } = useScreens();
  const [draft, setDraft] = useState(initialDraft);
  const [bundles, setBundles] = useState(() => storage.list());
  /** The newest bundles, for work that finishes after the render that started it. */
  const latestBundles = useRef(bundles);
  const [storageFailed, setStorageFailed] = useState(false);
  const [config, setConfig] = useState(loadConfig);
  const [favorite, setFavorite] = useState(loadExternalChatFavorite);
  const [reminderDefaults, setReminderDefaults] = useState(
    () => storage.loadReminderDefaults() ?? DEFAULT_RULES.reminders,
  );
  const calendarAccount = useCalendarAccount(calendarPort, storage);
  const [hasNewVersion, setHasNewVersion] = useState(false);
  useEffect(() => watchForNewVersion?.(() => setHasNewVersion(true)), [watchForNewVersion]);
  // Loading again would drop a message or a chat reply that isn't sorted yet.
  const canReload = !draft.text && draft.files.length === 0 && screen.name !== "chat";

  function saveBundle(bundle: SavedBundle): void {
    const now = latestBundles.current;
    latestBundles.current = now.some((b) => b.id === bundle.id)
      ? now.map((b) => (b.id === bundle.id ? bundle : b))
      : [bundle, ...now];
    setBundles(latestBundles.current);
    try {
      storage.save(bundle);
      setStorageFailed(false);
    } catch (error) {
      console.error(error); // full or blocked storage: the result is still on screen
      setStorageFailed(true);
    }
  }

  function updateBundle(id: string, change: (bundle: SavedBundle) => SavedBundle): void {
    const bundle = latestBundles.current.find((b) => b.id === id);
    if (bundle) saveBundle(change(bundle));
  }

  /** Show what was found, or say that nothing was. */
  function showResult(found: ExtractedBundle, unreadPages: number): string | undefined {
    if (found.events.length + found.tasks.length === 0) return NOTHING_FOUND;
    const ruled = applyRules(found, { ...DEFAULT_RULES, reminders: reminderDefaults });
    const bundle = { ...ruled, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    saveBundle(bundle);
    setDraft(EMPTY_DRAFT);
    open({ name: "result", bundleId: bundle.id, unreadPages });
    return undefined;
  }

  async function submit(input: ExtractionInput, signal: AbortSignal): Promise<string | undefined> {
    // The stored config leaves out keys still being typed; the one on screen doesn't.
    if (isConfigReady(loadConfig())) {
      const { bundle, unreadPages } = await extractor.extract(input, new Date(), signal);
      return showResult(bundle, unreadPages);
    }
    if (favorite) {
      const question = chatQuestion(input.text, input.files.length, new Date());
      open({ name: "chat", question, fileNames: input.files.map((file) => file.name) });
    } else {
      open({ name: "setup" });
    }
    return undefined;
  }

  function changeConfig(next: AgentConfig): void {
    setConfig(next);
    saveConfig(next);
  }

  function changeFavorite(next: ExternalChatProviderId | null): void {
    setFavorite(next);
    saveExternalChatFavorite(next);
  }

  function changeReminderDefaults(next: ReminderDefaults): void {
    setReminderDefaults(next);
    try {
      storage.saveReminderDefaults(next);
    } catch (error) {
      console.error(error); // blocked storage: the choice lasts until the page closes
    }
  }

  const openBundle = screen.name === "result" ? bundles.find((b) => b.id === screen.bundleId) : undefined;
  const openSettings = (): void => open({ name: "settings" });

  return (
    <>
      {hasNewVersion && canReload && <NewVersionBar onOpen={() => window.location.reload()} />}
      {storageFailed && <Alert text="לא הצלחתי לשמור בטלפון. אחרי סגירת האפליקציה הסידור הזה יימחק." />}
      {screen.name === "setup" ? (
        <SetupScreen
          onUseKey={openSettings}
          onUseChat={(chat) => {
            changeFavorite(chat);
            goHome();
          }}
          onBack={goHome}
        />
      ) : screen.name === "settings" ? (
        <SettingsScreen
          config={config}
          favorite={favorite}
          onConfigChange={changeConfig}
          onFavoriteChange={changeFavorite}
          reminderDefaults={reminderDefaults}
          onReminderDefaultsChange={changeReminderDefaults}
          calendarAccount={calendarAccount}
          onDone={goHome}
        />
      ) : screen.name === "chat" && favorite ? (
        <ChatScreen
          favorite={favorite}
          question={screen.question}
          fileNames={screen.fileNames}
          onReply={(reply) => showResult(readReply(reply), 0)}
          onChangeChat={openSettings}
          onBack={goHome}
        />
      ) : screen.name === "result" && openBundle ? (
        <ResultScreen
          key={openBundle.id}
          bundle={openBundle}
          unreadPages={screen.unreadPages}
          reminderDefaults={reminderDefaults}
          calendarLink={calendarLink}
          calendarFile={calendarFile}
          calendarAccount={calendarAccount}
          onUpdate={(change) => updateBundle(openBundle.id, change)}
          onBack={goHome}
        />
      ) : (
        <HomeScreen
          draft={draft}
          onDraftChange={setDraft}
          bundles={bundles}
          onSubmit={submit}
          onOpenBundle={(bundleId) => open({ name: "result", bundleId, unreadPages: 0 })}
          onOpenSettings={openSettings}
        />
      )}
    </>
  );
}
