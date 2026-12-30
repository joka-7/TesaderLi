import { useState, type ReactNode } from "react";
import { groupTasks, taskDetail } from "../../domain/checklist";
import { israelNow } from "../../domain/dates";
import type { ChecklistTaskItem, Child, ExtractedBundle } from "../../domain/models";
import { t } from "../../i18n";
import { ChildTag } from "./ChildTag";
import { Icon } from "./Icon";
import { TaskForm } from "./TaskForm";

export interface TaskListProps {
  readonly bundle: ExtractedBundle;
  readonly family: readonly Child[];
  readonly onChange: (task: ChecklistTaskItem) => void;
  readonly onRemove: (taskId: string) => void;
  /** How a dated task gets into a calendar; nothing for one with no date. */
  readonly calendarActions: (task: ChecklistTaskItem) => ReactNode;
  /** Opens KanDOne with the task; left out when the person doesn't want it. */
  readonly kandoneLink?: ((task: ChecklistTaskItem) => string) | undefined;
}

export function TaskList({ bundle, family, onChange, onRemove, calendarActions, kandoneLink }: TaskListProps) {
  const [editedId, setEditedId] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  function row(task: ChecklistTaskItem): ReactNode {
    if (task.id === editedId) {
      return (
        <TaskForm
          task={task}
          family={family}
          onSave={(next) => {
            onChange(next);
            setEditedId(null);
          }}
          onCancel={() => setEditedId(null)}
          onRemove={() => {
            setEditedId(null);
            onRemove(task.id);
          }}
        />
      );
    }
    const detail = task.completed ? "" : taskDetail(bundle, task);
    const isAdding = task.id === addedId;
    const isLate = !task.completed && task.dueDate !== undefined && task.dueDate < israelNow(new Date()).date;
    return (
      <div id={`item-${task.id}`}>
        <div className="flex items-center gap-2">
          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5">
            <input
              type="checkbox"
              checked={task.completed}
              onChange={() => onChange({ ...task, completed: !task.completed })}
              className="check"
            />
            <span className="min-w-0">
              <span className={`block text-base font-medium ${task.completed ? "text-muted line-through" : ""}`}>
                <bdi>{task.title}</bdi>
              </span>
              {isLate ? (
                <span className="block text-sm font-medium text-alert-ink">
                  {t.home.overdue}
                  {detail && ` · ${detail}`}
                </span>
              ) : (
                detail && <span className="block text-sm text-muted">{detail}</span>
              )}
            </span>
          </label>
          <ChildTag childId={task.childId} family={family} />
          <button
            type="button"
            onClick={() => setEditedId(task.id)}
            aria-label={t.edit(task.title)}
            className="icon-btn -me-2 text-muted"
          >
            <Icon name="edit" size={19} />
          </button>
        </div>
        {!task.completed && (task.dueDate || kandoneLink) && (
          <>
            <div className="-mb-2 flex justify-between text-sm font-medium text-accent">
              {task.dueDate && (
                <button
                  type="button"
                  aria-expanded={isAdding}
                  onClick={() => setAddedId(isAdding ? null : task.id)}
                  className="min-h-11"
                >
                  {isAdding ? t.close : t.tasks.toCalendar}
                </button>
              )}
              {kandoneLink && (
                <a href={kandoneLink(task)} target="_blank" rel="noreferrer" className="ms-auto flex min-h-11 items-center">
                  {t.tasks.toKandone}
                </a>
              )}
            </div>
            {isAdding && calendarActions(task)}
          </>
        )}
      </div>
    );
  }

  return groupTasks(bundle).map(({ heading, tasks }) => (
    <section key={heading} className="card">
      <h2 className="text-lg font-bold">{heading}</h2>
      <ul className="divide-y divide-line">
        {tasks.map((task) => (
          <li key={task.id} className="py-2 last:pb-0 [&>form]:border-0 [&>form]:px-0">
            {row(task)}
          </li>
        ))}
      </ul>
    </section>
  ));
}
