import { APP_HOMES } from "../../adapters/appLinks";
import { LINKED_APPS } from "../../domain/linkedApps";
import { t } from "../../i18n";
import { opensFiles } from "../handOver";
import { install, useInstallState } from "../install";
import { Icon } from "./Icon";

const FEEDBACK = "mailto:joka.dev.7@gmail.com?subject=TesaderLi";
const WEBSITE = "https://jk-dev-7.vercel.app";
const GITHUB = "https://github.com/joka-7";
const REPOSITORY = "https://github.com/joka-7/TesaderLi";
const ALL_APPS = "https://joka-7-apps.vercel.app";

function InstallRow() {
  const state = useInstallState();
  return (
    <div className="settings-row">
      <span className="text-accent">
        <Icon name="install" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-medium">{t.preferences.install}</span>
        {state !== "offered" && (
          <span className="block text-sm text-muted">
            {state === "installed"
              ? t.preferences.installed
              : opensFiles()
                ? t.preferences.installApple
                : t.preferences.installByHand}
          </span>
        )}
      </span>
      {state === "offered" && (
        <button type="button" className="btn w-auto" onClick={() => void install()}>
          {t.preferences.installAction}
        </button>
      )}
    </div>
  );
}

export interface HelpSettingsProps {
  readonly onOpenGuide: () => void;
  readonly isExplaining: boolean;
  readonly onExplain: (isExplaining: boolean) => void;
}

/** First in the settings: the guide, installing, and whether everything is explained. */
export function HelpSettings({ onOpenGuide, isExplaining, onExplain }: HelpSettingsProps) {
  return (
    <>
      <button type="button" className="settings-row" onClick={onOpenGuide}>
        <span className="text-accent">
          <Icon name="help" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-medium">{t.preferences.guide}</span>
          <span className="block text-sm text-muted">{t.preferences.guideHint}</span>
        </span>
        <span className="text-muted">
          <Icon name="forward" size={18} />
        </span>
      </button>
      <InstallRow />
      <label className="settings-row cursor-pointer">
        <span className="text-accent">
          <Icon name="lines" />
        </span>
        <span className="flex-1 text-base font-medium">{t.preferences.explainShow}</span>
        <input type="checkbox" role="switch" className="switch" checked={isExplaining} onChange={(e) => onExplain(e.target.checked)} />
      </label>
    </>
  );
}

export function MyApps() {
  const apps = [
    ...LINKED_APPS.map((app) => ({ url: APP_HOMES[app], name: t.preferences.appNames[app], use: t.preferences.appUses[app] })),
    { url: ALL_APPS, name: t.preferences.allApps, use: t.preferences.allAppsUse },
  ];
  return (
    <ul className="settings-card">
      {apps.map(({ url, name, use }) => (
        <li key={url}>
          <a href={url} target="_blank" rel="noreferrer" className="settings-row">
            <span className="min-w-0 flex-1">
              <span className="block text-base font-medium"><bdi>{name}</bdi></span>
              <span className="block text-sm text-muted">{use}</span>
            </span>
            <span className="text-muted">
              <Icon name="forward" size={18} />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function AboutLinks() {
  const link = "flex min-h-11 items-center px-2 font-bold text-accent";
  return (
    <div className="flex flex-wrap justify-around rounded-2xl border border-line bg-card px-1 py-1">
      <a href={GITHUB} target="_blank" rel="noreferrer" className={link}>
        GitHub
      </a>
      <a href={WEBSITE} target="_blank" rel="noreferrer" className={link}>
        {t.preferences.website}
      </a>
      <a href={REPOSITORY} target="_blank" rel="noreferrer" className={link}>
        {t.preferences.code}
      </a>
      <a href={t.privacyUrl} className={link}>
        {t.preferences.privacy}
      </a>
      <a href={FEEDBACK} className={link}>
        {t.preferences.feedback}
      </a>
    </div>
  );
}
