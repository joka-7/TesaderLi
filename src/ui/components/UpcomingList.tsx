import { useState } from "react";
import { dayLabel, israelNow, shortDate } from "../../domain/dates";
import type { Child, SavedBundle } from "../../domain/models";
import { plainTitle } from "../../domain/ruleEngine";
import { overdueTasks, undatedTasks, upcomingDays, type UpcomingItem } from "../../domain/upcoming";
import { t } from "../../i18n";
import { ChildTag } from "./ChildTag";
import { Choices } from "./Choices";

const FIRST_DAYS = 5;
const EVERYONE = "";

function whenOf(item: UpcomingItem): string {
  if (item.kind === "task") return t.tasks.words[item.task.category];
  return item.event.startTime && !item.event.isAllDay ? item.event.startTime : t.allDayShort;
}

function whatOf(item: UpcomingItem): string {
  if (item.kind === "task") return item.task.dueTime ? `${item.task.title}, ${item.task.dueTime}` : item.task.title;
  const title = plainTitle(item.event);
  return item.event.location ? `${title}, ${item.event.location}` : title;
}

export interface UpcomingListProps {
  readonly bundles: readonly SavedBundle[];
  readonly family: readonly Child[];
  readonly onOpen: (bundleId: string, itemId: string) => void;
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

  return (
    <section aria-labelledby="upcoming">
      <h2 id="upcoming" className="mt-6 mb-2 text-lg font-bold">
        {t.home.upcoming}
      </h2>
      {family.length > 0 && (
        <Choices
          label={t.home.whose}
          options={[{ value: EVERYONE, text: t.home.everyone }, ...family.map(({ id, name }) => ({ value: id, text: name }))]}
          value={childId}
          onChange={setChosen}
        />
      )}
      {late.length > 0 && (
        <section>
          <h3 className="mt-3.5 mb-1.5 font-bold text-alert-ink">{t.home.overdue}</h3>
          <ul className="card divide-y divide-line py-0">
            {late.map(({ bundleId, task }) => (
              <li key={`${bundleId}/${task.id}`}>
                <button type="button" onClick={() => onOpen(bundleId, task.id)} className="flex w-full items-center gap-3 py-3 text-start">
                  <span className="w-15 shrink-0 font-bold text-alert-ink ltr:w-17">{shortDate(task.dueDate)}</span>
                  <span dir="auto" className="own-text min-w-0 flex-1 truncate">
                    {task.title}
                  </span>
                  <ChildTag childId={task.childId} family={family} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {days.length === 0 && late.length === 0 && undated.length === 0 && <p className="py-4 text-muted">{t.home.nothingAhead}</p>}
      {shown.map(({ date, items }) => (
        <section key={date}>
          <h3 className="mt-3.5 mb-1.5 font-bold first-letter:uppercase">{date === today ? `${t.dates.today}, ${dayLabel(date)}` : dayLabel(date)}</h3>
          <ul className="card divide-y divide-line py-0">
            {items.map((item) => {
              const itemId = item.kind === "event" ? item.event.id : item.task.id;
              return (
                <li key={`${item.bundleId}/${itemId}`}>
                  <button
                    type="button"
                    onClick={() => onOpen(item.bundleId, itemId)}
                    className="flex w-full items-center gap-3 py-3 text-start"
                  >
                    <span className="w-15 shrink-0 font-bold ltr:w-17">{whenOf(item)}</span>
                    <span dir="auto" className="own-text min-w-0 flex-1 truncate">
                      {whatOf(item)}
                    </span>
                    <ChildTag childId={item.childId} family={family} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {undated.length > 0 && (
        <section>
          <h3 className="mt-3.5 mb-1.5 font-bold">{t.home.undated}</h3>
          <ul className="card divide-y divide-line py-0">
            {(isWhole ? undated : undated.slice(0, FIRST_DAYS)).map(({ bundleId, task }) => (
              <li key={`${bundleId}/${task.id}`}>
                <button type="button" onClick={() => onOpen(bundleId, task.id)} className="flex w-full items-center gap-3 py-3 text-start">
                  <span className="w-15 shrink-0 font-bold ltr:w-17">{t.tasks.words[task.category]}</span>
                  <span dir="auto" className="own-text min-w-0 flex-1 truncate">
                    {task.title}
                  </span>
                  <ChildTag childId={task.childId} family={family} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(days.length > shown.length || (!isWhole && undated.length > FIRST_DAYS)) && (
        <button type="button" onClick={() => setIsWhole(true)} className="mt-1 w-full py-2 font-medium text-accent">
          {t.home.whole}
        </button>
      )}
    </section>
  );
}
