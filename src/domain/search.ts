/** Finding a saved message by anything it holds. */

import { normalize } from "./deduplicator";
import type { SavedBundle } from "./models";

function textsOf({ title, events, tasks, contacts, shopping }: SavedBundle): readonly (string | undefined)[] {
  return [
    title,
    ...events.flatMap((event) => [event.title, event.location, event.notes]),
    ...tasks.map((task) => task.title),
    ...contacts.flatMap((contact) => [contact.name, contact.role, contact.phone]),
    ...shopping.map((item) => item.name),
  ];
}

/** Those holding the words, whatever their case and punctuation; all of them for an empty search. */
export function searchBundles(bundles: readonly SavedBundle[], query: string): readonly SavedBundle[] {
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  if (words.length === 0) return bundles;
  return bundles.filter((bundle) => {
    const held = textsOf(bundle).map((text) => normalize(text ?? ""));
    return words.every((word) => held.some((text) => text.includes(word)));
  });
}
