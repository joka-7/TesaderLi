/**
 * Everything the app keeps, as one document. Each item has an id and the time
 * it last changed, so two copies (a phone and its backup, or two devices) can be
 * put together without losing what either of them holds.
 */

import { canonical } from "./canonical";
import type { Language } from "../i18n";
import type { LinkedApp } from "./linkedApps";
import type { Child, KnownPrice, SavedBundle, Stamped } from "./models";
import type { ReminderDefaults } from "./ruleEngine";

export const DATA_VERSION = 2;

export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const TEXT_SIZES = ["small", "normal", "large"] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

/** Left out: still as the app came. */
export interface Settings extends Stamped {
  readonly reminders?: ReminderDefaults;
  readonly theme?: Theme;
  readonly textSize?: TextSize;
  readonly language?: Language;
  /** What the AI finds is written in `language`, whatever language the message is in. */
  readonly translateItems?: boolean;
  /** Other apps the person doesn't want buttons for. */
  readonly hiddenApps?: readonly LinkedApp[];
  /** The calendar the app made for itself at Google, so that no device makes a second one. */
  readonly ownCalendarId?: string;
}

export interface AppData {
  readonly version: typeof DATA_VERSION;
  /** Newest first. */
  readonly bundles: readonly SavedBundle[];
  readonly children: readonly Child[];
  readonly prices: readonly KnownPrice[];
  readonly settings: Settings;
  /** When each removed item was removed, so that an older copy doesn't bring it back. */
  readonly deleted: Readonly<Record<string, string>>;
}

export const EMPTY_DATA: AppData = {
  version: DATA_VERSION,
  bundles: [],
  children: [],
  prices: [],
  settings: {},
  deleted: {},
};

type Item = Stamped & { readonly id: string };

export const LISTS = ["events", "tasks", "contacts", "shopping"] as const;

export const childKey = ({ id }: Item): string => `child/${id}`;
export const bundleKey = ({ id }: Item): string => `bundle/${id}`;
export const priceItemKey = ({ id }: Item): string => `price/${id}`;
/** Item ids are only unique within their message. */
export const itemKey = (bundle: SavedBundle) => ({ id }: Item): string => `${bundle.id}/${id}`;

const changedAt = (item: Stamped): string => item.updatedAt ?? "";
const newer = <T extends Stamped>(a: T, b: T): T => (changedAt(a) > changedAt(b) ? a : b);

function isSame(a: Stamped, b: Stamped): boolean {
  return canonical({ ...a, updatedAt: undefined }) === canonical({ ...b, updatedAt: undefined });
}

/** The bundle without its items, which carry times of their own. */
export const headOf = (bundle: SavedBundle): SavedBundle => ({
  ...bundle,
  events: [],
  tasks: [],
  contacts: [],
  shopping: [],
});

/** Stamp what changed between two states with `now`, and note what was removed. */
export function recordChanges(before: AppData, after: AppData, now: Date): AppData {
  if (after === before) return before;
  const updatedAt = now.toISOString();
  const deleted: Record<string, string> = { ...after.deleted };

  function stamp<T extends Item>(old: readonly T[], next: readonly T[], keyOf: (item: Item) => string): readonly T[] {
    if (next === old) return old;
    for (const item of old) if (!next.some(({ id }) => id === item.id)) deleted[keyOf(item)] = updatedAt;
    return next.map((item) => {
      const known = old.find(({ id }) => id === item.id);
      if (known && isSame(known, item)) return known;
      delete deleted[keyOf(item)];
      return { ...item, updatedAt };
    });
  }

  for (const old of before.bundles) {
    if (!after.bundles.some(({ id }) => id === old.id)) deleted[bundleKey(old)] = updatedAt;
  }

  const bundles = after.bundles.map((bundle): SavedBundle => {
    const known = before.bundles.find(({ id }) => id === bundle.id);
    if (known === bundle) return bundle;
    delete deleted[bundleKey(bundle)];
    const head = known && isSame(headOf(known), headOf(bundle)) ? known : { updatedAt };
    return {
      ...bundle,
      events: stamp(known?.events ?? [], bundle.events, itemKey(bundle)),
      tasks: stamp(known?.tasks ?? [], bundle.tasks, itemKey(bundle)),
      contacts: stamp(known?.contacts ?? [], bundle.contacts, itemKey(bundle)),
      shopping: stamp(known?.shopping ?? [], bundle.shopping, itemKey(bundle)),
      ...(head.updatedAt ? { updatedAt: head.updatedAt } : {}),
    };
  });
  const children = stamp(before.children, after.children, childKey);
  const prices = stamp(before.prices, after.prices, priceItemKey);
  const settings = isSame(before.settings, after.settings) ? before.settings : { ...after.settings, updatedAt };
  return { ...after, bundles, children, prices, settings, deleted };
}

/** Both copies together: every item once, as it was last changed, without what was removed since. */
export function mergeData(a: AppData, b: AppData): AppData {
  const deleted: Record<string, string> = { ...a.deleted };
  for (const [key, at] of Object.entries(b.deleted)) if (at > (deleted[key] ?? "")) deleted[key] = at;

  function join<T extends Item>(ours: readonly T[], theirs: readonly T[], keyOf: (item: Item) => string): readonly T[] {
    const byId = new Map(ours.map((item) => [item.id, item]));
    for (const item of theirs) byId.set(item.id, newer(byId.get(item.id) ?? item, item));
    return [...byId.values()].filter((item) => {
      const removedAt = deleted[keyOf(item)];
      if (removedAt && changedAt(item) <= removedAt) return false;
      delete deleted[keyOf(item)]; // it came back after it was removed
      return true;
    });
  }

  const byId = new Map(a.bundles.map((bundle) => [bundle.id, bundle]));
  for (const theirs of b.bundles) {
    const ours = byId.get(theirs.id) ?? theirs;
    const parts = Object.fromEntries(LISTS.map((list) => [list, join<Item>(ours[list], theirs[list], itemKey(theirs))]));
    byId.set(theirs.id, { ...newer(ours, theirs), ...parts });
  }
  for (const bundle of byId.values()) {
    // As with items: gone, unless the message itself changed after it was removed, as a restored one does.
    // Ticking something in it on another device changes the item, not the message.
    const removedAt = deleted[bundleKey(bundle)];
    if (!removedAt) continue;
    if (changedAt(bundle) <= removedAt) byId.delete(bundle.id);
    else delete deleted[bundleKey(bundle)];
  }
  return {
    version: DATA_VERSION,
    bundles: [...byId.values()].sort((x, y) => y.createdAt.localeCompare(x.createdAt)),
    children: join(a.children, b.children, childKey),
    prices: join(a.prices, b.prices, priceItemKey),
    settings: newer(a.settings, b.settings),
    deleted,
  };
}

/** Bring a backup back: also what was removed here since, as that is what a backup is for. */
export function restoreData(current: AppData, backup: AppData, now: Date): AppData {
  const merged = mergeData({ ...current, deleted: {} }, { ...backup, deleted: {} });
  return recordChanges(current, { ...merged, deleted: current.deleted }, now);
}
