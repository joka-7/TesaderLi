import type { SavedBundle } from "../domain/models";

/** Where bundles live between visits. Newest first. */
export interface StoragePort {
  list(): readonly SavedBundle[];
  /** Add the bundle, or replace the one with the same id. */
  save(bundle: SavedBundle): void;
}
