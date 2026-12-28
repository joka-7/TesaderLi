import type { SavedBundle } from "../domain/models";
import type { CalendarConnection } from "./calendarAccountPort";

/** What this device keeps between visits. */
export interface StoragePort {
  /** Newest first. */
  list(): readonly SavedBundle[];
  /** Add the bundle, or replace the one with the same id. */
  save(bundle: SavedBundle): void;
  loadConnection(): CalendarConnection | null;
  /** `null` forgets it. */
  saveConnection(connection: CalendarConnection | null): void;
}
