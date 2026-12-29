import type { AddState } from "../../domain/calendarAdds";
import type { CalendarEventItem } from "../../domain/models";
import { minutesBeforeStart, upcomingReminders } from "../../domain/reminders";
import type { CalendarAdds } from "../useCalendarAdds";
import { Alert } from "./Alert";

const BUTTON_TEXTS: Readonly<Record<Exclude<AddState, "added">, string>> = {
  new: "הוסף ליומן",
  changed: "עדכן ביומן",
};

/** "Add all" sits at the bottom of the screen; the event it failed on may be out of sight. */
function bringIntoView(element: HTMLElement | null): void {
  element?.scrollIntoView({ block: "center" });
}

export interface AccountActionsProps {
  readonly event: CalendarEventItem;
  readonly adds: CalendarAdds;
}

/** Adding to a calendar of the connected account. */
export function AccountActions({ event, adds }: AccountActionsProps) {
  const state = adds.stateOf(event);
  const holding = adds.holding(event);
  const hasReminderAfterStart = upcomingReminders(event, new Date()).some((r) => minutesBeforeStart(event, r) < 0);
  return (
    <>
      {hasReminderAfterStart && (
        <p className="mt-1.5 text-sm text-muted">תזכורת ביום האירוע עצמו לא עוברת ליומן המחובר.</p>
      )}
      {adds.calendars.length > 1 && (
        <label className="mt-2.5 flex items-center gap-2">
          <span className="text-sm text-muted">יומן</span>
          <select
            className="field min-w-0 flex-1"
            value={adds.calendarOf(event)}
            disabled={adds.isBusy}
            onChange={(change) => adds.choose(event, change.target.value)}
          >
            {adds.calendars.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      {holding.length > 0 && (
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <p role="status" className="min-w-0 font-medium text-accent">
            ✓ נמצא ביומן <bdi>{holding.join(", ")}</bdi>
          </p>
          {state === "added" && (
            <button
              type="button"
              disabled={adds.isBusy}
              onClick={() => void adds.add([event])}
              className="shrink-0 py-2 text-sm text-muted underline"
            >
              הוסף שוב
            </button>
          )}
        </div>
      )}
      {state !== "added" && (
        <button
          type="button"
          className="btn-outline mt-2.5 disabled:opacity-50"
          disabled={adds.isBusy}
          onClick={() => void adds.add([event])}
        >
          {BUTTON_TEXTS[state]}
        </button>
      )}
      {adds.problem?.eventId === event.id && (
        <div ref={bringIntoView}>
          <Alert text={adds.problem.text} detail={adds.problem.detail} />
        </div>
      )}
    </>
  );
}
