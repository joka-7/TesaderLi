/** The app's data as separate records, the shape Drive sync keeps: one per item, so two devices can each change another. */

import { childKey, EMPTY_DATA, headOf, itemKey, LISTS, priceItemKey, type AppData } from "./appData";
import { canonical } from "./canonical";
import type { SavedBundle } from "./models";
import { readAppData } from "./storedData";

export type SyncRecord = Record<string, unknown> & { id: string };

const SETTINGS_ID = "settings";

export function toRecords(data: AppData): readonly SyncRecord[] {
  return [
    ...data.bundles.flatMap((bundle) => [
      { id: `bundle/${bundle.id}`, kind: "bundle", item: headOf(bundle) },
      ...LISTS.flatMap((list) =>
        bundle[list].map((item) => ({ id: itemKey(bundle)(item), kind: list, bundleId: bundle.id, item })),
      ),
    ]),
    ...data.children.map((item) => ({ id: childKey(item), kind: "child", item })),
    ...data.prices.map((item) => ({ id: priceItemKey(item), kind: "price", item })),
    ...(data.settings.updatedAt ? [{ id: SETTINGS_ID, kind: "settings", item: data.settings }] : []),
    ...Object.entries(data.deleted).map(([id, deletedAt]) => ({ id, kind: "deleted", deletedAt })),
  ];
}

/** Items of a message whose own record is missing are left for the next sync, which brings it. */
export function fromRecords(records: readonly SyncRecord[]): AppData {
  const ofKind = (kind: string): readonly SyncRecord[] => records.filter((record) => record["kind"] === kind);
  const bundles = ofKind("bundle").map(({ item }) => ({
    ...(item as Partial<SavedBundle>),
    ...Object.fromEntries(
      LISTS.map((list) => [
        list,
        ofKind(list)
          .filter((record) => record["bundleId"] === (item as Partial<SavedBundle> | null)?.id)
          .map((record) => record["item"]),
      ]),
    ),
  }));
  const deleted = Object.fromEntries(ofKind("deleted").map((record) => [record.id, record["deletedAt"]]));
  const settings = ofKind("settings")[0]?.["item"];
  return (
    readAppData({
      version: EMPTY_DATA.version,
      bundles,
      children: ofKind("child").map((record) => record["item"]),
      prices: ofKind("price").map((record) => record["item"]),
      settings,
      deleted,
    }) ?? EMPTY_DATA
  );
}

/** The records Drive doesn't hold as they are here. */
export function recordsToSend(data: AppData, held: readonly SyncRecord[]): readonly SyncRecord[] {
  const known = new Map(held.map((record) => [record.id, canonical(record)]));
  return toRecords(data).filter((record) => known.get(record.id) !== canonical(record));
}
