/** Which saved messages to let go of when there are too many to keep. */

import type { SavedBundle } from "./models";

/** Something in it is still ahead, or still to be done. */
function isNeeded({ events, tasks, shopping }: SavedBundle, today: string): boolean {
  return (
    events.some(({ endDate }) => endDate >= today) ||
    tasks.some(({ completed }) => !completed) ||
    shopping.some(({ bought }) => !bought)
  );
}

/** At most `max` of them, newest first: the oldest finished ones go first, and only then the oldest of the rest. */
export function trimBundles(bundles: readonly SavedBundle[], max: number, today: string): readonly SavedBundle[] {
  let extra = bundles.length - max;
  if (extra <= 0) return bundles;
  const dropped = new Set<SavedBundle>();
  for (const bundle of bundles.toReversed()) {
    if (extra > 0 && !isNeeded(bundle, today)) {
      dropped.add(bundle);
      extra--;
    }
  }
  return bundles.filter((bundle) => !dropped.has(bundle)).slice(0, max);
}
