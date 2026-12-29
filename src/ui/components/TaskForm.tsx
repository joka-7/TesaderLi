import { useState, type FormEvent } from "react";
import type { ChecklistTaskItem, Child } from "../../domain/models";
import { ChildSelect } from "./ChildSelect";

export interface TaskFormProps {
  readonly task: ChecklistTaskItem;
  readonly family: readonly Child[];
  readonly onSave: (task: ChecklistTaskItem) => void;
  readonly onCancel: () => void;
  readonly onRemove: () => void;
}

export function TaskForm({ task, family, onSave, onCancel, onRemove }: TaskFormProps) {
  const [title, setTitle] = useState(task.title);
  const [dueDate, setDueDate] = useState(task.dueDate ?? "");
  const [dueTime, setDueTime] = useState(task.dueTime ?? "");
  const [childId, setChildId] = useState(task.childId ?? "");

  function submit(submitted: FormEvent): void {
    submitted.preventDefault();
    const { dueDate: _date, dueTime: _time, childId: _child, ...rest } = task;
    onSave({
      ...rest,
      title: title.trim() || task.title,
      ...(dueDate ? { dueDate, ...(dueTime ? { dueTime } : {}) } : {}),
      ...(childId ? { childId } : {}),
    });
  }

  return (
    <form onSubmit={submit} className="card space-y-3">
      <label className="block">
        <span className="text-sm text-muted">משימה</span>
        <input className="field" required value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-sm text-muted">עד תאריך</span>
          <input type="date" className="field px-2" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        </label>
        <label className="block">
          <span className="text-sm text-muted">שעה</span>
          <input
            type="time"
            className="field px-2"
            disabled={!dueDate}
            value={dueTime}
            onChange={(event) => setDueTime(event.target.value)}
          />
        </label>
      </div>
      <ChildSelect value={childId} family={family} onChange={setChildId} />
      <button type="submit" className="btn">
        שמירה
      </button>
      <div className="flex justify-between">
        <button type="button" className="py-2 font-medium text-accent" onClick={onCancel}>
          ביטול
        </button>
        <button type="button" className="py-2 font-medium text-alert-ink" onClick={onRemove}>
          מחיקת המשימה
        </button>
      </div>
    </form>
  );
}
