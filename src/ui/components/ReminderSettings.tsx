import type { ReminderDefaults } from "../../domain/ruleEngine";
import { t } from "../../i18n";
import { ReminderEditor } from "./ReminderEditor";

export interface ReminderSettingsProps {
  readonly defaults: ReminderDefaults;
  readonly onChange: (defaults: ReminderDefaults) => void;
}

export function ReminderSettings({ defaults, onChange }: ReminderSettingsProps) {
  return (
    <>
      <p className="settings-explain text-sm text-muted">{t.preferences.remindersNote}</p>
      <h3 className="mt-3 mb-1.5 font-medium">{t.preferences.exam}</h3>
      <p className="-mt-1 mb-1.5 text-sm text-muted">{t.preferences.examHint}</p>
      <ReminderEditor reminders={defaults.exam} kind="day" onChange={(exam) => onChange({ ...defaults, exam })} />
      <h3 className="mt-2 mb-1.5 font-medium">{t.preferences.timed}</h3>
      <ReminderEditor reminders={defaults.timed} kind="before" onChange={(timed) => onChange({ ...defaults, timed })} />
    </>
  );
}
