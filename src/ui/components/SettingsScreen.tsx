import {
  EXTERNAL_CHAT_PROVIDERS,
  isConfigReady,
  isKnownProvider,
  PROVIDERS,
  type AgentConfig,
  type ExternalChatProviderId,
} from "modeldispatcher-browser-agent";
import { ModelPicker } from "modeldispatcher-react-ui";
import { useLayoutEffect, useState, type ReactNode } from "react";
import { TEXT_SIZES, THEMES, type AppData, type Settings } from "../../domain/appData";
import type { Child } from "../../domain/models";
import type { ReminderDefaults } from "../../domain/ruleEngine";
import { DEFAULT_LANGUAGE, t } from "../../i18n";
import type { CalendarAccount } from "../useCalendarAccount";
import type { CloudSync } from "../useCloudSync";
import { AboutLinks, HelpSettings, MyApps } from "./AppLinks";
import { BackupSettings } from "./BackupSettings";
import { CalendarSettings } from "./CalendarSettings";
import { Choices } from "./Choices";
import { DeleteData } from "./DeleteData";
import { DriveSettings } from "./DriveSettings";
import { FamilySettings } from "./FamilySettings";
import { LanguageSettings } from "./LanguageSettings";
import { LinkedAppSettings } from "./LinkedAppSettings";
import { Page } from "./Page";
import { ReminderSettings } from "./ReminderSettings";
import { SettingsRow } from "./SettingsRow";

function aiSummary(config: AgentConfig, favorite: ExternalChatProviderId | null): string {
  if (isConfigReady(config)) {
    const names = config.providers.map(({ provider }) => (isKnownProvider(provider) ? PROVIDERS[provider].name : provider));
    return t.preferences.aiKeys(names.join(", "));
  }
  return favorite ? t.preferences.aiChat(EXTERNAL_CHAT_PROVIDERS[favorite].name) : t.preferences.aiMissing;
}

function Group({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mx-2 mb-1.5 font-bold text-accent">{title}</h2>
      {children}
    </section>
  );
}

export interface SettingsScreenProps {
  /** Someone sent here to set the AI up finds it open. */
  readonly isForAi: boolean;
  readonly config: AgentConfig;
  readonly favorite: ExternalChatProviderId | null;
  readonly onConfigChange: (config: AgentConfig) => void;
  readonly onFavoriteChange: (favorite: ExternalChatProviderId | null) => void;
  readonly data: AppData;
  readonly reminderDefaults: ReminderDefaults;
  readonly onSettingsChange: (change: Settings) => void;
  readonly onFamilyChange: (family: readonly Child[]) => void;
  readonly onRestore: (backup: AppData) => void;
  readonly onDeleteAll: () => void;
  /** `null` where syncing isn't offered. */
  readonly cloud: CloudSync | null;
  /** `null` leaves the calendar connection out altogether. */
  readonly calendarAccount: CalendarAccount | null;
  readonly onOpenGuide: () => void;
  readonly onDone: () => void;
}

export function SettingsScreen({
  isForAi,
  config,
  favorite,
  onConfigChange,
  onFavoriteChange,
  data,
  reminderDefaults,
  onSettingsChange,
  onFamilyChange,
  onRestore,
  onDeleteAll,
  cloud,
  calendarAccount,
  onOpenGuide,
  onDone,
}: SettingsScreenProps) {
  const [isExplaining, setIsExplaining] = useState(false);
  // The settings open at their top, wherever the screen before was scrolled to.
  useLayoutEffect(() => window.scrollTo(0, 0), []);
  return (
    <Page
      title={t.settings}
      onBack={onDone}
      footer={
        <button type="button" className="btn" onClick={onDone}>
          {t.done}
        </button>
      }
    >
      <div className={`settings space-y-5 px-3 py-4 ${isExplaining ? "show-explain" : ""}`}>
        <Group title={t.preferences.groups.help}>
          <div className="settings-card">
            <HelpSettings onOpenGuide={onOpenGuide} isExplaining={isExplaining} onExplain={setIsExplaining} />
          </div>
        </Group>
        <Group title={t.preferences.groups.display}>
          <div className="settings-card">
            <LanguageSettings settings={data.settings} onChange={onSettingsChange} />
            <section aria-labelledby="look" className="card">
              <h3 id="look" className="mb-2 text-base font-bold">
                {t.preferences.theme}
              </h3>
              <Choices
                isSegmented
                label={t.preferences.theme}
                options={THEMES.map((theme) => ({ value: theme, text: t.preferences.themes[theme] }))}
                value={data.settings.theme ?? "system"}
                onChange={(theme) => onSettingsChange({ theme })}
              />
            </section>
            <section aria-labelledby="text-size" className="card">
              <h3 id="text-size" className="mb-2 text-base font-bold">
                {t.preferences.textSize}
              </h3>
              <Choices
                isSegmented
                label={t.preferences.textSize}
                options={TEXT_SIZES.map((size) => ({ value: size, text: t.preferences.textSizes[size] }))}
                value={data.settings.textSize ?? "normal"}
                onChange={(textSize) => onSettingsChange({ textSize })}
              />
              <p className="settings-explain mt-1.5 text-sm text-muted">{t.preferences.textSizeHint}</p>
            </section>
          </div>
        </Group>
        <Group title={t.preferences.groups.family}>
          <div className="settings-card">
            <FamilySettings family={data.children} onChange={onFamilyChange} />
            <div className="card py-0">
              <SettingsRow title={t.preferences.reminders} summary={t.preferences.remindersSummary}>
                <ReminderSettings
                  defaults={reminderDefaults}
                  onChange={(reminders) => onSettingsChange({ reminders })}
                />
              </SettingsRow>
            </div>
          </div>
        </Group>
        <Group title={t.preferences.groups.ai}>
          <div className="settings-card">
            <div className="card py-0">
              <SettingsRow title={t.preferences.ai} summary={aiSummary(config, favorite)} isOpenAtFirst={isForAi || (!isConfigReady(config) && favorite === null)}>
                <p className="settings-explain mb-4 rounded-[9px] bg-note px-2.5 py-2 text-sm">{t.preferences.aiNote}</p>
                <ModelPicker
                  config={config}
                  onConfigChange={onConfigChange}
                  externalChatFavorite={favorite}
                  onExternalChatFavoriteChange={onFavoriteChange}
                  locale={data.settings.language ?? DEFAULT_LANGUAGE}
                />
              </SettingsRow>
            </div>
            <div className="card py-0">
              <LinkedAppSettings
                hidden={data.settings.hiddenApps ?? []}
                onChange={(hiddenApps) => onSettingsChange({ hiddenApps })}
              />
            </div>
            {calendarAccount && <CalendarSettings account={calendarAccount} />}
          </div>
        </Group>
        <Group title={t.preferences.groups.backup}>
          <div className="settings-card">
            {cloud && <DriveSettings cloud={cloud} />}
            <BackupSettings data={data} onRestore={onRestore} />
          </div>
        </Group>
        <Group title={t.preferences.groups.myApps}>
          <MyApps />
        </Group>
        <Group title={t.preferences.groups.about}>
          <AboutLinks />
        </Group>
        <DeleteData isSynced={cloud?.isOn ?? false} onDelete={onDeleteAll} />
        <p className="text-center text-sm text-muted">{t.preferences.credit}</p>
      </div>
    </Page>
  );
}
