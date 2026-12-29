/** Links that open another app with something ready in it. */

import type { CalendarEventItem, ExtractedBundle } from "../domain/models";
import { eventWhen } from "../domain/labels";
import { internationalPhone, whatsappDigits } from "../domain/phone";
import { plainTitle } from "../domain/ruleEngine";
import { t } from "../i18n";

/** Meetings on a screen: nowhere to drive to. */
const ONLINE = /https?:|zoom|teams|\bmeet\b|online|en ligne|\bvisio\b|זום|אונליין|מקוון|טלפונ/i;

/** Not every app reads a plus sign as a space. */
const query = (fields: Record<string, string>): string => new URLSearchParams(fields).toString().replaceAll("+", "%20");

/** `undefined` when the event has no place to drive to. */
export function wazeLink({ location }: CalendarEventItem): string | undefined {
  if (!location || ONLINE.test(location)) return undefined;
  return `https://waze.com/ul?${query({ q: location, navigate: "yes" })}`;
}

/** One event as a message, with what has to be brought to it. */
export function eventMessage(bundle: ExtractedBundle, event: CalendarEventItem, childName?: string): string {
  const toBring = bundle.tasks.filter((task) => task.category === "equipment" && task.eventId === event.id);
  return [
    `*${plainTitle(event)}*${childName ? ` (${childName})` : ""}`,
    eventWhen(event),
    event.location,
    event.notes,
    toBring.length > 0 ? t.tasks.bringList(toBring.map(({ title }) => title).join(", ")) : undefined,
  ]
    .filter((line) => line !== undefined)
    .join("\n");
}

/** Opens WhatsApp with the text ready; the person picks whom to send it to. */
export function whatsappTextLink(text: string): string {
  return `https://wa.me/?${query({ text })}`;
}

export function whatsappChatLink(phone: string): string | undefined {
  const digits = whatsappDigits(phone);
  return digits && `https://wa.me/${digits}`;
}

export function callLink(phone: string): string {
  return `tel:${encodeURI(internationalPhone(phone)).replaceAll("#", "%23")}`;
}
