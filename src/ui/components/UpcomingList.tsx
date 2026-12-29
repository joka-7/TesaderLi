import { useState } from "react";
import { dayLabel, israelNow } from "../../domain/dates";
import type { Child, SavedBundle } from "../../domain/models";
import { plainTitle } from "../../domain/ruleEngine";
import { upcomingDays, type UpcomingItem } from "../../domain/upcoming";
import { ChildTag } from "./ChildTag";
import { Choices } from "./Choices";

const FIRST_DAYS = 5;
const EVERYONE = "";
const TASK_WORDS = { payment: "לשלם", equipment: "להביא", action: "לעשות" } as const;

function whenOf(item: UpcomingItem): string {
  if (item.kind === "task") return TASK_WORDS[item.task.category];
  return item.event.startTime && !item.event.isAllDay ? item.event.startTime : "כל היום";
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
  if (all.length === 0) return null;
  const days = childId ? upcomingDays(bundles, today, childId) : all;
  const shown = isWhole ? days : days.slice(0, FIRST_DAYS);

  return (
    <section aria-labelledby="upcoming">
      <h2 id="upcoming" className="mt-6 mb-2 text-lg font-bold">
        בקרוב
      </h2>
      {family.length > 0 && (
        <Choices
          label="של מי להציג"
          options={[{ value: EVERYONE, text: "כולם" }, ...family.map(({ id, name }) => ({ value: id, text: name }))]}
          value={childId}
          onChange={setChosen}
        />
      )}
      {days.length === 0 && <p className="py-4 text-muted">אין כאן כלום בקרוב.</p>}
      {shown.map(({ date, items }) => (
        <section key={date}>
          <h3 className="mt-3.5 mb-1.5 font-bold">{date === today ? `היום, ${dayLabel(date)}` : dayLabel(date)}</h3>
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
                    <span className="w-15 shrink-0 font-bold">{whenOf(item)}</span>
                    <span className="min-w-0 flex-1 truncate">{whatOf(item)}</span>
                    <ChildTag childId={item.childId} family={family} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {days.length > shown.length && (
        <button type="button" onClick={() => setIsWhole(true)} className="mt-1 w-full py-2 font-medium text-accent">
          כל מה שבהמשך
        </button>
      )}
    </section>
  );
}
