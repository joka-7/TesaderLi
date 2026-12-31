import type { Settings } from "../../domain/appData";
import { DEFAULT_LANGUAGE, LANGUAGES, t } from "../../i18n";
import { Choices } from "./Choices";

export interface LanguageSettingsProps {
  readonly settings: Settings;
  readonly onChange: (change: Settings) => void;
}

export function LanguageSettings({ settings, onChange }: LanguageSettingsProps) {
  return (
    <section aria-labelledby="language" className="card">
      <h3 id="language" className="mb-2 text-base font-bold">
        {t.preferences.language}
      </h3>
      <Choices
        isSegmented
        label="שפה / Language / Langue"
        options={LANGUAGES}
        value={settings.language ?? DEFAULT_LANGUAGE}
        onChange={(language) => onChange({ language })}
      />
      <label className="mt-3 flex cursor-pointer items-center justify-between gap-3">
        <span>
          <span className="font-medium">{t.preferences.translateItems}</span>
          <span className="settings-explain block text-sm text-muted">{t.preferences.translateItemsHint}</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          className="switch"
          checked={settings.translateItems ?? false}
          onChange={(event) => onChange({ translateItems: event.target.checked })}
        />
      </label>
    </section>
  );
}
