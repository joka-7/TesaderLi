import { useState } from "react";
import type { BeforeReminder, DayReminder, Reminder, SpokenUnit } from "../../domain/models";
import { MAX_REMINDERS } from "../../domain/reminders";
import { t } from "../../i18n";
import { Icon } from "./Icon";

/** Calendars remind at most four weeks ahead. */
const MAX_AMOUNT: Readonly<Record<SpokenUnit, number>> = { minutes: 40320, hours: 672, days: 28, weeks: 4 };

const NEW_REMINDERS: Readonly<Record<Reminder["kind"], Reminder>> = {
  day: { kind: "day", daysBefore: 1, time: "09:00" },
  before: { kind: "before", amount: 1, unit: "hours" },
};

interface AmountProps {
  readonly amount: number;
  readonly unit: SpokenUnit;
  readonly units: readonly SpokenUnit[];
  /** Called with every complete choice, and not while the number is missing or out of range. */
  readonly onChange: (amount: number, unit: SpokenUnit) => void;
}

/** How many, and of what. */
function Amount({ amount, unit, units, onChange }: AmountProps) {
  // What was typed, so that half a number is never rewritten.
  const [text, setText] = useState(String(amount));
  const [chosen, setChosen] = useState(unit);
  const isValid = (value: string, of: SpokenUnit): boolean =>
    /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= MAX_AMOUNT[of];
  const change = (value: string, of: SpokenUnit): void => {
    setText(value);
    setChosen(of);
    if (isValid(value, of)) onChange(Number(value), of);
  };
  return (
    <>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_AMOUNT[chosen]}
        className="field w-20 px-2 text-center"
        aria-label={t.reminders.howMany}
        aria-invalid={!isValid(text, chosen)}
        value={text}
        onChange={(event) => change(event.target.value, chosen)}
      />
      <select
        className="field min-w-0 flex-1 px-2"
        aria-label={t.reminders.whichUnit}
        value={chosen}
        onChange={(event) => change(text, units.find((u) => u === event.target.value) ?? chosen)}
      >
        {units.map((u) => (
          <option key={u} value={u}>
            {t.reminders.unitNames[u]}
          </option>
        ))}
      </select>
      {!isValid(text, chosen) && (
        <p role="alert" className="w-full text-sm text-alert-ink">
          {t.reminders.invalid(MAX_AMOUNT[chosen])}
        </p>
      )}
    </>
  );
}

interface RowProps<T extends Reminder> {
  readonly reminder: T;
  readonly onChange: (reminder: T) => void;
}

function DayFields({ reminder, onChange }: RowProps<DayReminder>) {
  const { daysBefore } = reminder;
  const inWeeks = daysBefore > 0 && daysBefore % 7 === 0;
  return (
    <>
      <select
        className="field w-auto flex-1 px-2"
        aria-label={t.reminders.whichDay}
        value={daysBefore === 0 ? "same" : "before"}
        onChange={(event) => onChange({ ...reminder, daysBefore: event.target.value === "same" ? 0 : 1 })}
      >
        <option value="same">{t.reminders.sameDay}</option>
        <option value="before">{t.reminders.beforeDay}</option>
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
      {daysBefore > 0 && (
        <div className="flex w-full flex-wrap gap-2">
          <Amount
            amount={inWeeks ? daysBefore / 7 : daysBefore}
            unit={inWeeks ? "weeks" : "days"}
            units={["days", "weeks"]}
            onChange={(amount, unit) => onChange({ ...reminder, daysBefore: unit === "weeks" ? amount * 7 : amount })}
          />
        </div>
      )}
    </>
  );
}

function BeforeFields({ reminder, onChange }: RowProps<BeforeReminder>) {
  const { amount } = reminder;
  const inWeeks = reminder.unit === "days" && amount > 0 && amount % 7 === 0;
  return (
    <>
      <select
        className="field w-auto flex-1 px-2"
        aria-label={t.reminders.howLongBefore}
        value={amount === 0 ? "start" : "before"}
        onChange={(event) =>
          onChange(
            event.target.value === "start"
              ? { kind: "before", amount: 0, unit: "minutes" }
              : { kind: "before", amount: 15, unit: "minutes" },
          )
        }
      >
        <option value="start">{t.reminders.atStart}</option>
        <option value="before">{t.reminders.beforeStart}</option>
      </select>
      {amount > 0 && (
        <div className="flex w-full flex-wrap gap-2">
          <Amount
            amount={inWeeks ? amount / 7 : amount}
            unit={inWeeks ? "weeks" : reminder.unit}
            units={["minutes", "hours", "days", "weeks"]}
            onChange={(next, unit) =>
              onChange(
                unit === "weeks"
                  ? { kind: "before", amount: next * 7, unit: "days" }
                  : { kind: "before", amount: next, unit },
              )
            }
          />
        </div>
      )}
    </>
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
          // Rows have no identity of their own, so their place is their key; after a removal they start over.
          <li key={`${index}/${reminders.length}`} className="flex items-start gap-1">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 rounded-xl border border-line bg-card p-2">
              {reminder.kind === "day" ? (
                <DayFields reminder={reminder} onChange={(next) => replace(index, next)} />
              ) : (
                <BeforeFields reminder={reminder} onChange={(next) => replace(index, next)} />
              )}
            </div>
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
