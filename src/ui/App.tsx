import {
  EXTERNAL_CHAT_PROVIDERS,
  isConfigReady,
  isKnownProvider,
  PROVIDERS,
  loadConfig,
  loadExternalChatFavorite,
  saveConfig,
  saveExternalChatFavorite,
  type AgentConfig,
  type ExternalChatProviderId,
} from "modeldispatcher-browser-agent";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { readReply } from "../adapters/dispatcherExtractor";
import { chatQuestion } from "../adapters/extractionPrompt";
import { restoreData, type AppData, type Settings } from "../domain/appData";
import { israelNow } from "../domain/dates";
import { findChanges, keepBoth, placeUndated, takeChange } from "../domain/eventChanges";
import { withTried, type LessonId } from "../domain/guide";
import type { EventChange, ExtractedBundle, FoundBundle, SavedBundle, ShoppingItem } from "../domain/models";
import { applyRules, DEFAULT_RULES } from "../domain/ruleEngine";
import { putBack } from "../domain/putBack";
import { rememberPrice, withKnownPrices } from "../domain/shopping";
import { DEFAULT_LANGUAGE, speak, t } from "../i18n";
import type { CalendarAccountPort } from "../ports/calendarAccountPort";
import type { CalendarFilePort, CalendarLinkPort } from "../ports/calendarExportPort";
import type { CloudPort } from "../ports/cloudPort";
import type { ExtractionInput, ExtractorPort } from "../ports/extractorPort";
import type { StoragePort } from "../ports/storagePort";
import { AddScreen } from "./components/AddScreen";
import { Alert } from "./components/Alert";
import { ChatScreen } from "./components/ChatScreen";
import { GuideCard } from "./components/GuideCard";
import { GuideScreen } from "./components/GuideScreen";
import { HomeScreen } from "./components/HomeScreen";
import { NewVersionBar } from "./components/NewVersionBar";
import { ResultScreen } from "./components/ResultScreen";
import { SettingsScreen } from "./components/SettingsScreen";
import { SetupScreen } from "./components/SetupScreen";
import { ShoppingScreen } from "./components/ShoppingScreen";
import { UndoBar } from "./components/UndoBar";
import { showLanguage } from "./language";
import { useScreens } from "./screens";
import { showTextSize, showTheme } from "./theme";
import { useAppData } from "./useAppData";
import { useCalendarAccount } from "./useCalendarAccount";
import { useCloudSync } from "./useCloudSync";

const providerName = (id: string): string => (isKnownProvider(id) ? PROVIDERS[id].name : id);

const EMPTY_DRAFT: ExtractionInput = { text: "", files: [] };

export interface AppProps {
  readonly extractor: ExtractorPort;
  readonly storage: StoragePort;
  readonly calendarLink: CalendarLinkPort;
  readonly calendarFile: CalendarFilePort;
  /** Both `null` when this copy of the app was built without them. */
  readonly cloud: CloudPort | null;
  readonly calendarAccount: CalendarAccountPort | null;
  /** This is a first visit, so the guide is offered. */
  readonly isGuideOffered: boolean;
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
  cloud: cloudPort,
  calendarAccount: calendarPort,
  isGuideOffered,
  initialDraft = EMPTY_DRAFT,
  watchForNewVersion,
}: AppProps) {
  const { screen, open, goHome } = useScreens();
  const [draft, setDraft] = useState(initialDraft);
  const appData = useAppData(storage);
  const { data, change } = appData;
  const { bundles, children } = data;
  const { language = DEFAULT_LANGUAGE, translateItems = false } = data.settings;
  speak(language); // before anything below reads a text
  useLayoutEffect(() => showLanguage(language), [language]);
  const itemLanguage = translateItems ? { itemLanguage: language } : {};
  const reminderDefaults = data.settings.reminders ?? DEFAULT_RULES.reminders;
  const cloud = useCloudSync(cloudPort, appData);
  const [config, setConfig] = useState(loadConfig);
  const [favorite, setFavorite] = useState(loadExternalChatFavorite);
  const calendarAccount = useCalendarAccount(calendarPort, storage, data.settings.ownCalendarId, (ownCalendarId) =>
    changeSettings({ ownCalendarId }),
  );
  /** The message sorted last. Never stored; it is only for an app that plans from the text itself. */
  const [lastMessage, setLastMessage] = useState({ bundleId: "", text: "" });
  const [guide, setGuide] = useState(() => storage.loadGuide());
  const [isOffering, setIsOffering] = useState(isGuideOffered);
  const [hasNewVersion, setHasNewVersion] = useState(false);
  /** A message as it was before the last removal, while that can be undone. */
  const [removed, setRemoved] = useState<SavedBundle | null>(null);
  const forgetRemoved = useCallback(() => setRemoved(null), []);
  // A screen reader is told about a new screen by its title.
  const shownScreen = useRef(screen.name);
  useEffect(() => {
    if (shownScreen.current === screen.name) return;
    shownScreen.current = screen.name;
    if (screen.name !== "guide") document.querySelector("h1")?.focus({ preventScroll: true });
  }, [screen.name]);
  useEffect(() => showTheme(data.settings.theme), [data.settings.theme]);
  useEffect(() => showTextSize(data.settings.textSize), [data.settings.textSize]);
  useEffect(() => watchForNewVersion?.(() => setHasNewVersion(true)), [watchForNewVersion]);
  // Loading again would drop a message or a chat reply that isn't sorted yet.
  const canReload = !draft.text && draft.files.length === 0 && screen.name !== "chat" && screen.name !== "guide" && screen.name !== "add";

  function updateBundle(id: string, update: (bundle: SavedBundle) => SavedBundle): void {
    change((now) => ({ ...now, bundles: now.bundles.map((bundle) => (bundle.id === id ? update(bundle) : bundle)) }));
  }

  /** Show what was found, or say that nothing was. */
  function showResult(found: FoundBundle, unreadPages: number): string | undefined {
    const today = israelNow(new Date()).date;
    const placed = placeUndated(found, bundles, today);
    if (placed.events.length + placed.tasks.length + placed.shopping.length + placed.contacts.length === 0) {
      return found.undated.length > 0 ? t.app.noDateFound : t.app.nothingFound;
    }
    const ruled = applyRules(placed, { ...DEFAULT_RULES, reminders: reminderDefaults });
    const changes = findChanges(ruled.events, bundles, today);
    const bundle: SavedBundle = {
      ...ruled,
      shopping: withKnownPrices(ruled.shopping, data.prices),
      ...(changes.length > 0 ? { changes } : {}),
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    change((now) => ({ ...now, bundles: [bundle, ...now.bundles] }));
    setLastMessage({ bundleId: bundle.id, text: draft.text.trim() });
    setDraft(EMPTY_DRAFT);
    open({ name: "result", bundleId: bundle.id, unreadPages });
    return undefined;
  }

  /** Through a chat app: the question goes there, and the answer is pasted back. */
  function askOutside(input: ExtractionInput): void {
    const question = chatQuestion(input.text, input.files.length, {
      now: new Date(),
      children: children.map(({ name }) => name),
      ...itemLanguage,
    });
    open({ name: "chat", question, fileNames: input.files.map((file) => file.name) });
  }

  async function submit(input: ExtractionInput, signal: AbortSignal): Promise<string | undefined> {
    // The stored config leaves out keys still being typed; the one on screen doesn't.
    if (isConfigReady(loadConfig())) {
      const { bundle, unreadPages } = await extractor.extract(input, { now: new Date(), children, ...itemLanguage }, signal);
      return showResult(bundle, unreadPages);
    }
    if (favorite) {
      askOutside(input);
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

  function changeSettings(settings: Settings): void {
    change((now) => ({ ...now, settings: { ...now.settings, ...settings } }));
  }

  function changeShopping(bundleId: string, item: ShoppingItem): void {
    updateBundle(bundleId, (now) => ({ ...now, shopping: now.shopping.map((s) => (s.id === item.id ? item : s)) }));
    change((now) => ({ ...now, prices: rememberPrice(now.prices, item) }));
  }

  function addByHand(found: ExtractedBundle): void {
    const bundle: SavedBundle = {
      ...found,
      shopping: withKnownPrices(found.shopping, data.prices),
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    change((now) => ({ ...now, bundles: [bundle, ...now.bundles] }));
    open({ name: "result", bundleId: bundle.id, unreadPages: 0 });
  }

  function removeShopping(bundleId: string, itemId: string): void {
    setRemoved(bundles.find(({ id }) => id === bundleId) ?? null);
    updateBundle(bundleId, (now) => ({ ...now, shopping: now.shopping.filter((item) => item.id !== itemId) }));
  }

  function openGuide(lessonId?: LessonId): void {
    setIsOffering(false);
    open({ name: "guide", ...(lessonId ? { lessonId } : {}) });
  }

  function rememberTried(id: LessonId): void {
    const next = withTried(guide, id);
    setGuide(next);
    try {
      storage.saveGuide(next);
    } catch (error) {
      console.error(error); // the list just doesn't show it as tried next time
    }
  }

  function restore(backup: AppData): void {
    change((now) => restoreData(now, backup, new Date()));
  }

  function deleteAll(): void {
    storage.clear();
    window.history.replaceState(null, "", "/"); // the open screen is kept there
    window.location.reload();
  }

  const savedEventOf = ({ savedBundleId, savedEventId }: EventChange) =>
    bundles.find(({ id }) => id === savedBundleId)?.events.find(({ id }) => id === savedEventId);

  const openBundle = screen.name === "result" ? bundles.find((b) => b.id === screen.bundleId) : undefined;
  const openSettings = (): void => open({ name: "settings" });
  const openAiSettings = (): void => open({ name: "settings", isForAi: true });
  const openBundleAt = (bundleId: string, itemId?: string): void =>
    open({ name: "result", bundleId, unreadPages: 0, ...(itemId ? { itemId } : {}) });

  return (
    <>
      {hasNewVersion && canReload && <NewVersionBar onOpen={() => window.location.reload()} />}
      {appData.saveFailed && <Alert text={t.app.saveFailed} />}
      {removed && (
        <UndoBar
          onUndo={() => {
            change((now) => putBack(now, removed));
            forgetRemoved();
          }}
          onClose={forgetRemoved}
        />
      )}
      {screen.name === "shopping" ? (
        <ShoppingScreen bundles={bundles} onChange={changeShopping} onRemove={removeShopping} onBack={goHome} onAdd={() => open({ name: "add", isItem: true })} />
      ) : screen.name === "add" ? (
        <AddScreen family={children} reminderDefaults={reminderDefaults} onAdd={addByHand} onBack={goHome} isItem={screen.isItem ?? false} />
      ) : screen.name === "setup" ? (
        <SetupScreen
          onUseKey={openAiSettings}
          onUseChat={(chat) => {
            changeFavorite(chat);
            goHome();
          }}
          onBack={goHome}
        />
      ) : screen.name === "settings" ? (
        <SettingsScreen
          isForAi={screen.isForAi ?? false}
          config={config}
          favorite={favorite}
          onConfigChange={changeConfig}
          onFavoriteChange={changeFavorite}
          data={data}
          reminderDefaults={reminderDefaults}
          onSettingsChange={changeSettings}
          onFamilyChange={(family) => change((now) => ({ ...now, children: family }))}
          onRestore={restore}
          onDeleteAll={deleteAll}
          cloud={cloud}
          calendarAccount={calendarAccount}
          onOpenGuide={() => openGuide()}
          onDone={goHome}
        />
      ) : screen.name === "guide" ? (
        <GuideScreen
          lessonId={screen.lessonId}
          tried={guide.tried}
          isAiReady={isConfigReady(config) || favorite !== null}
          hiddenApps={data.settings.hiddenApps ?? []}
          calendarLink={calendarLink}
          calendarFile={calendarFile}
          onTried={rememberTried}
          onOpenLesson={openGuide}
          onOpenAi={isConfigReady(config) || favorite !== null ? openAiSettings : () => open({ name: "setup" })}
          onOpenSettings={openSettings}
          onClose={goHome}
        />
      ) : screen.name === "chat" ? (
        <ChatScreen
          favorite={favorite}
          question={screen.question}
          fileNames={screen.fileNames}
          onReply={(reply) => showResult(readReply(reply, children), 0)}
          onChangeChat={openAiSettings}
          onBack={goHome}
        />
      ) : screen.name === "result" && openBundle ? (
        <ResultScreen
          key={`${openBundle.id}/${screen.itemId ?? ""}`}
          bundle={openBundle}
          itemId={screen.itemId}
          unreadPages={screen.unreadPages}
          message={lastMessage.bundleId === openBundle.id ? lastMessage.text : ""}
          hiddenApps={data.settings.hiddenApps ?? []}
          family={children}
          reminderDefaults={reminderDefaults}
          calendarLink={calendarLink}
          calendarFile={calendarFile}
          calendarAccount={calendarAccount}
          onUpdate={(update) => updateBundle(openBundle.id, update)}
          onShoppingChange={(item) => changeShopping(openBundle.id, item)}
          savedEventOf={savedEventOf}
          onTakeChange={(taken) =>
            change((now) => ({ ...now, bundles: takeChange(now.bundles, openBundle.id, taken) }))
          }
          onKeepBoth={({ eventId }) =>
            change((now) => ({ ...now, bundles: keepBoth(now.bundles, openBundle.id, eventId) }))
          }
          onOpen={openBundleAt}
          onBack={goHome}
          onRemoved={setRemoved}
          onDelete={() => {
            setRemoved(openBundle);
            change((now) => ({ ...now, bundles: now.bundles.filter(({ id }) => id !== openBundle.id) }));
            goHome();
          }}
        />
      ) : (
        <HomeScreen
          draft={draft}
          onDraftChange={setDraft}
          bundles={bundles}
          family={children}
          onSubmit={submit}
          onOpenBundle={openBundleAt}
          onSync={cloud?.needsSignIn && cloud.isBehind ? () => void cloud.sync() : null}
          ai={{
            keys: isConfigReady(config) ? config.providers.map(({ provider }) => providerName(provider)) : [],
            chat: favorite ? EXTERNAL_CHAT_PROVIDERS[favorite].name : null,
            onSettings: openAiSettings,
          }}
          onAskOutside={askOutside}
          onOpenSettings={openSettings}
          onOpenShopping={() => open({ name: "shopping" })}
          onAddByHand={() => open({ name: "add" })}
        />
      )}
      {isOffering && screen.name === "home" && !draft.text && draft.files.length === 0 && (
        <GuideCard
          text={t.guide.offer}
          buttons={[
            { text: t.guide.start, onClick: () => openGuide("basics"), isMain: true },
            { text: t.guide.notNow, onClick: () => setIsOffering(false) },
          ]}
        />
      )}
    </>
  );
}
