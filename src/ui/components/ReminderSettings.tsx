import type { ReminderDefaults } from "../../domain/ruleEngine";
import { ReminderEditor } from "./ReminderEditor";

export interface ReminderSettingsProps {
  readonly defaults: ReminderDefaults;
  readonly onChange: (defaults: ReminderDefaults) => void;
}

export function ReminderSettings({ defaults, onChange }: ReminderSettingsProps) {
  return (
    <section aria-labelledby="reminder-settings" className="card mb-5">
      <h2 id="reminder-settings" className="text-base font-bold">
        תזכורות
      </h2>
      <p className="mt-0.5 text-sm text-muted">שינוי כאן חל על הודעות חדשות. באירוע שכבר נמצא משנים על הכרטיס שלו.</p>
      <h3 className="mt-3 mb-1.5 font-medium">מבחן</h3>
      <ReminderEditor reminders={defaults.exam} kind="day" onChange={(exam) => onChange({ ...defaults, exam })} />
      <h3 className="mt-2 mb-1.5 font-medium">כל אירוע אחר עם שעה</h3>
      <ReminderEditor reminders={defaults.timed} kind="before" onChange={(timed) => onChange({ ...defaults, timed })} />
    </section>
  );
}
