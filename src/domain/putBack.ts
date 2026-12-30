/** Undoing a removal. */

import { LISTS, type AppData } from "./appData";
import type { SavedBundle } from "./models";

type Item = { readonly id: string };

/** The list as it is now, with what `before` had and it lacks, each back in its place. */
function withMissing<T extends Item>(now: readonly T[], before: readonly T[]): readonly T[] {
  const result = [...now];
  before.forEach((item, index) => {
    if (!result.some(({ id }) => id === item.id)) result.splice(index, 0, item);
  });
  return result;
}

/** Bring back what was removed from a message since `before`, or the whole message. */
export function putBack(data: AppData, before: SavedBundle): AppData {
  const now = data.bundles.find(({ id }) => id === before.id);
  if (!now) {
    return { ...data, bundles: [...data.bundles, before].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
  }
  const lists = Object.fromEntries(LISTS.map((list) => [list, withMissing<Item>(now[list], before[list])]));
  return { ...data, bundles: data.bundles.map((bundle) => (bundle === now ? { ...now, ...lists } : bundle)) };
}
