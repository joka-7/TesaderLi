import { daysBeforeLabel } from "../../domain/labels";
import type { BeforeReminder, DayReminder, Reminder } from "../../domain/models";
import { MAX_REMINDERS } from "../../domain/reminders";
import { t } from "../../i18n";
import { Icon } from "./Icon";

const DAY_CHOICES = [0, 1, 2, 3, 4, 5, 6, 7, 14, 21, 28];

const BEFORE_CHOICES: readonly BeforeReminder[] = (
  [
    ["minutes", [5, 10, 15, 30, 45]],
    ["hours", [1, 2, 3, 4, 6, 12]],
    ["days", [1, 2, 3, 7]],
  ] as const
).flatMap(([unit, amounts]) => amounts.map((amount) => ({ kind: "before" as const, amount, unit })));

const NEW_REMINDERS: Readonly<Record<Reminder["kind"], Reminder>> = {
  day: { kind: "day", daysBefore: 1, time: "09:00" },
  before: { kind: "before", amount: 1, unit: "hours" },
};

interface RowProps<T extends Reminder> {
  readonly reminder: T;
  readonly onChange: (reminder: T) => void;
}

function DayFields({ reminder, onChange }: RowProps<DayReminder>) {
  const choices = DAY_CHOICES.includes(reminder.daysBefore) ? DAY_CHOICES : [reminder.daysBefore, ...DAY_CHOICES];
  return (
    <>
      <select
        className="field min-w-0 flex-1 px-2"
        aria-label={t.reminders.whichDay}
        value={reminder.daysBefore}
        onChange={(event) => onChange({ ...reminder, daysBefore: Number(event.target.value) })}
      >
        {choices.map((days) => (
          <option key={days} value={days}>
            {daysBeforeLabel(days)}
          </option>
        ))}
      </select>
      <input
        type="time"
        className="field w-auto px-2"
        aria-label={t.reminders.whichHour}
        value={reminder.time}
        onChange={(event) => {
          // An emptied field keeps the last hour: a reminder always has one.
          if (event.target.value) onChange({ ...reminder, time: event.target.value });
        }}
      />
    </>
  );
}

const keyOf = ({ amount, unit }: BeforeReminder): string => `${amount} ${unit}`;

function BeforeFields({ reminder, onChange }: RowProps<BeforeReminder>) {
  const isOffered = BEFORE_CHOICES.some((choice) => keyOf(choice) === keyOf(reminder));
  const choices = isOffered ? BEFORE_CHOICES : [reminder, ...BEFORE_CHOICES];
  return (
    <select
      className="field min-w-0 flex-1"
      aria-label={t.reminders.howLongBefore}
      value={keyOf(reminder)}
      onChange={(event) => {
        const chosen = choices.find((choice) => keyOf(choice) === event.target.value);
        if (chosen) onChange(chosen);
      }}
    >
      {choices.map((choice) => (
        <option key={keyOf(choice)} value={keyOf(choice)}>
          {t.reminders.before(choice.amount, choice.unit)}
        </option>
      ))}
    </select>
  );
}

export interface ReminderEditorProps {
  readonly reminders: readonly Reminder[];
  /** What "add" adds: a day and an hour, or a time before the start. */
  readonly kind: Reminder["kind"];
  /** Called at every change; there is nothing to save. */
  readonly onChange: (reminders: readonly Reminder[]) => void;
}

export function ReminderEditor({ reminders, kind, onChange }: ReminderEditorProps) {
  const replace = (index: number, next: Reminder): void => onChange(reminders.map((r, i) => (i === index ? next : r)));
  return (
    <div>
      <ul className="space-y-2">
        {reminders.map((reminder, index) => (
          // Rows have no identity of their own and hold no state, so their place is their key.
          <li key={index} className="flex items-center gap-2">
            {reminder.kind === "day" ? (
              <DayFields reminder={reminder} onChange={(next) => replace(index, next)} />
            ) : (
              <BeforeFields reminder={reminder} onChange={(next) => replace(index, next)} />
            )}
            <button
              type="button"
              aria-label={t.reminders.remove}
              onClick={() => onChange(reminders.filter((_, i) => i !== index))}
              className="icon-btn -me-1 text-muted"
            >
              <Icon name="close" size={18} />
            </button>
          </li>
        ))}
      </ul>
      {reminders.length < MAX_REMINDERS && (
        <button
          type="button"
          onClick={() => onChange([...reminders, NEW_REMINDERS[kind]])}
          className="py-2 text-sm font-bold text-accent"
        >
          {t.reminders.add}
        </button>
      )}
    </div>
  );
}
