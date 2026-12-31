import type { CalendarEventItem, Child } from "./models";

/** A calendar is shared by the whole family, so the title there says which child it is for. */
export function withChildName(event: CalendarEventItem, family: readonly Child[]): CalendarEventItem {
  const name = family.find(({ id }) => id === event.childId)?.name;
  return !name || event.title.includes(name) ? event : { ...event, title: `${event.title} (${name})` };
}
