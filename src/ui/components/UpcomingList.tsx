import { useState } from "react";
import { israelNow, shortDate } from "../../domain/dates";
import type { Child, SavedBundle } from "../../domain/models";
import { plainTitle } from "../../domain/ruleEngine";
import { overdueTasks, undatedTasks, upcomingDays, type OverdueTask, type UpcomingItem } from "../../domain/upcoming";
import { t } from "../../i18n";
import { ChildDot } from "./ChildDot";
import { Choices } from "./Choices";

const FIRST_DAYS = 5;
const EVERYONE = "";

const idOf = (item: UpcomingItem): string => (item.kind === "event" ? item.event.id : item.task.id);

function hourOf(item: UpcomingItem): string | undefined {
  if (item.kind === "task") return item.task.dueTime;
  return item.event.isAllDay ? undefined : item.event.startTime;
}

function whatOf(item: UpcomingItem): string {
  if (item.kind === "task") return item.task.title;
  const title = plainTitle(item.event);
  return item.event.location ? `${title}, ${item.event.location}` : title;
}

interface Line {
  readonly key: string;
  readonly bundleId: string;
  readonly itemId: string;
  /** The day, or for an undated task what there is to do. */
  readonly when: string;
  readonly hour?: string | undefined;
  readonly what: string;
  readonly childId: string | undefined;
  readonly isLate?: boolean;
}

const lateLine = ({ bundleId, task }: OverdueTask): Line => ({
  key: `${bundleId}/${task.id}`,
  bundleId,
  itemId: task.id,
  when: shortDate(task.dueDate),
  what: task.title,
  childId: task.childId,
  isLate: true,
});

const dayLines = (date: string, items: readonly UpcomingItem[], today: string): readonly Line[] =>
  items.map((item) => ({
    key: `${item.bundleId}/${idOf(item)}`,
    bundleId: item.bundleId,
    itemId: idOf(item),
    when: date === today ? t.dates.today : shortDate(date),
    hour: hourOf(item),
    what: whatOf(item),
    childId: item.childId,
  }));

interface LinesProps {
  readonly lines: readonly Line[];
  readonly family: readonly Child[];
  readonly onOpen: (bundleId: string, itemId: string) => void;
}

function Lines({ lines, family, onOpen }: LinesProps) {
  return (
    <ul className="divide-y divide-line">
      {lines.map((line) => (
        <li key={line.key}>
          <button type="button" onClick={() => onOpen(line.bundleId, line.itemId)} className="flex min-h-11 w-full items-center gap-3 py-2.5 text-start">
            <span className={`w-13 shrink-0 text-sm font-bold ${line.isLate ? "text-alert-ink" : "text-muted"}`}>
              {line.isLate && <span className="sr-only">{t.home.overdue} </span>}
              {line.when}
              {line.hour && <span className="block font-medium">{line.hour}</span>}
            </span>
            <span dir="auto" className="own-text min-w-0 flex-1 truncate text-base">
              {line.what}
            </span>
            <ChildDot childId={line.childId} family={family} />
          </button>
        </li>
      ))}
    </ul>
  );
}

export interface UpcomingListProps extends Omit<LinesProps, "lines"> {
  readonly bundles: readonly SavedBundle[];
}

/** What is ahead, from all the messages together. */
export function UpcomingList({ bundles, family, onOpen }: UpcomingListProps) {
  const [chosen, setChosen] = useState(EVERYONE);
  const [isWhole, setIsWhole] = useState(false);
  const today = israelNow(new Date()).date;
  const childId = family.some(({ id }) => id === chosen) ? chosen : EVERYONE;
  const all = upcomingDays(bundles, today);
  if (all.length === 0 && overdueTasks(bundles, today).length === 0 && undatedTasks(bundles).length === 0) return null;
  const late = overdueTasks(bundles, today, childId || undefined);
  const undated = undatedTasks(bundles, childId || undefined);
  const days = childId ? upcomingDays(bundles, today, childId) : all;
  const shown = isWhole ? days : days.slice(0, FIRST_DAYS);
  const lines: readonly Line[] = [
    ...late.map(lateLine),
    ...shown.flatMap(({ date, items }) => dayLines(date, items, today)),
    ...(isWhole ? undated : undated.slice(0, FIRST_DAYS)).map(({ bundleId, task }) => ({
      key: `${bundleId}/${task.id}`,
      bundleId,
      itemId: task.id,
      when: t.tasks.words[task.category],
      what: task.title,
      childId: task.childId,
    })),
  ];

  return (
    <section aria-labelledby="upcoming" className="card">
      <h2 id="upcoming" className="mb-2 scroll-mt-3 text-lg font-bold">
        {t.home.upcoming}
      </h2>
      {family.length > 0 && (
        <Choices
          isQuiet
          label={t.home.whose}
          options={[{ value: EVERYONE, text: t.home.everyone }, ...family.map(({ id, name }) => ({ value: id, text: name }))]}
          value={childId}
          onChange={setChosen}
        />
      )}
      {lines.length === 0 ? <p className="py-4 text-muted">{t.home.nothingAhead}</p> : <Lines lines={lines} family={family} onOpen={onOpen} />}
      {(days.length > shown.length || (!isWhole && undated.length > FIRST_DAYS)) && (
        <button type="button" onClick={() => setIsWhole(true)} className="mt-1 w-full py-2 font-medium text-accent">
          {t.home.whole}
        </button>
      )}
    </section>
  );
}
