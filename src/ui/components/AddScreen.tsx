import { useState, type FormEvent } from "react";
import { israelNow } from "../../domain/dates";
import { DEPARTMENTS, type CalendarEventItem, type Child, type Department, type ExtractedBundle } from "../../domain/models";
import type { ReminderDefaults } from "../../domain/ruleEngine";
import { t } from "../../i18n";
import { Choices } from "./Choices";
import { EventForm } from "./EventForm";
import { Page } from "./Page";
import { TaskForm } from "./TaskForm";

type Kind = "event" | "task" | "item";

export interface AddScreenProps {
  readonly family: readonly Child[];
  readonly reminderDefaults: ReminderDefaults;
  readonly onAdd: (found: ExtractedBundle) => void;
  readonly onBack: () => void;
  readonly isItem: boolean;
}

const EMPTY: ExtractedBundle = { title: "", events: [], tasks: [], contacts: [], shopping: [], skipped: 0 };

function ItemForm({ onAdd }: { readonly onAdd: (found: ExtractedBundle) => void }) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("1");
  const [department, setDepartment] = useState<Department>("other");

  function submit(submitted: FormEvent): void {
    submitted.preventDefault();
    if (!name.trim()) return;
    const item = { id: "s1", name: name.trim(), amount: Number(amount) || 1, department, bought: false };
    onAdd({ ...EMPTY, title: t.byHand.shoppingTitle, shopping: [item] });
  }

  return (
    <form onSubmit={submit} className="card space-y-3">
      <label className="block">
        <span className="text-sm text-muted">{t.shopping.product}</span>
        <input className="field" required value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="block">
        <span className="text-sm text-muted">{t.shopping.amount()}</span>
        <input type="number" inputMode="decimal" min="0" step="any" className="field" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      <select
        className="field"
        aria-label={t.byHand.what}
        value={department}
        onChange={(e) => setDepartment(e.target.value as Department)}
      >
        {DEPARTMENTS.map((id) => (
          <option key={id} value={id}>
            {t.shopping.departments[id]}
          </option>
        ))}
      </select>
      <button type="submit" className="btn">
        {t.byHand.title}
      </button>
    </form>
  );
}

/** Writing something down without a message and without the AI. */
export function AddScreen({ family, reminderDefaults, onAdd, onBack, isItem }: AddScreenProps) {
  const [kind, setKind] = useState<Kind>(isItem ? "item" : "event");
  const [blankEvent] = useState<CalendarEventItem>(() => {
    const today = israelNow(new Date()).date;
    return { id: "e1", title: "", category: "general", startDate: today, endDate: today, isAllDay: true, reminders: [] };
  });
  return (
    <Page title={t.byHand.title} onBack={onBack}>
      <div className="space-y-3 px-4 py-4">
        <Choices
          label={t.byHand.what}
          options={(["event", "task", "item"] as const).map((value) => ({ value, text: t.byHand[value] }))}
          value={kind}
          onChange={setKind}
        />
        {kind === "event" && (
          <EventForm
            event={blankEvent}
            family={family}
            reminderDefaults={reminderDefaults}
            onSave={(event) => onAdd({ ...EMPTY, title: event.title, events: [event] })}
            onCancel={onBack}
          />
        )}
        {kind === "task" && (
          <TaskForm
            task={{ id: "t1", title: "", category: "action", completed: false }}
            family={family}
            onSave={(task) => onAdd({ ...EMPTY, title: task.title, tasks: [task] })}
            onCancel={onBack}
          />
        )}
        {kind === "item" && <ItemForm onAdd={onAdd} />}
      </div>
    </Page>
  );
}
