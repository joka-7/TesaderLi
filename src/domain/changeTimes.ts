import { LISTS, type AppData } from "./appData";
import type { Stamped } from "./models";

/** The newest change anywhere in the data; empty when nothing was changed since times are kept. */
export function latestChange(data: AppData): string {
  const items: readonly Stamped[] = [
    ...data.bundles.flatMap((bundle) => [bundle, ...LISTS.flatMap((list): readonly Stamped[] => bundle[list])]),
    ...data.children,
    ...data.prices,
    data.settings,
  ];
  return [...items.map(({ updatedAt = "" }) => updatedAt), ...Object.values(data.deleted)].reduce(
    (latest, at) => (at > latest ? at : latest),
    "",
  );
}
