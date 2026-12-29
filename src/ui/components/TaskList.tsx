import { groupTasks, taskDetail } from "../../domain/checklist";
import type { ExtractedBundle } from "../../domain/models";

export interface TaskListProps {
  readonly bundle: ExtractedBundle;
  readonly onToggle: (taskId: string) => void;
}

export function TaskList({ bundle, onToggle }: TaskListProps) {
  return groupTasks(bundle).map(({ heading, tasks }) => (
    <section key={heading}>
      <h2 className="mt-4 mb-2 font-bold first:mt-0">{heading}</h2>
      <ul className="space-y-2.5">
        {tasks.map((task) => {
          const detail = task.completed ? "" : taskDetail(bundle, task);
          return (
            <li key={task.id}>
              <label className="card flex cursor-pointer items-center gap-3.5">
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => onToggle(task.id)}
                  className="check"
                />
                <span className="min-w-0">
                  <span
                    className={`block text-base font-medium ${task.completed ? "text-muted line-through" : ""}`}
                  >
                    {task.title}
                  </span>
                  {detail && <span className="block text-sm text-muted">{detail}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  ));
}
