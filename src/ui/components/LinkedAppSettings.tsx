import { LINKED_APPS, type LinkedApp } from "../../domain/linkedApps";
import { t } from "../../i18n";

export interface LinkedAppSettingsProps {
  readonly hidden: readonly LinkedApp[];
  readonly onChange: (hidden: readonly LinkedApp[]) => void;
}

/** Which other apps the cards offer. */
export function LinkedAppSettings({ hidden, onChange }: LinkedAppSettingsProps) {
  const shown = LINKED_APPS.filter((app) => !hidden.includes(app));
  return (
    <section aria-labelledby="linked-apps" className="card">
      <h3 id="linked-apps" className="text-base font-bold">
        {t.preferences.apps}
      </h3>
      <p className="settings-explain text-sm text-muted">{t.preferences.appsNote}</p>
      <ul className="mt-1">
        {LINKED_APPS.map((app) => (
          <li key={app}>
            <label className="flex cursor-pointer items-center justify-between gap-3 py-2">
              <span>
                <bdi className="font-medium">{t.preferences.appNames[app]}</bdi>
                <span className="block text-sm text-muted">{t.preferences.appUses[app]}</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                className="switch"
                checked={shown.includes(app)}
                onChange={() => onChange(shown.includes(app) ? [...hidden, app] : hidden.filter((h) => h !== app))}
              />
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
