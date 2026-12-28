import type { SavedBundle } from "../domain/models";
import type { ReminderDefaults } from "../domain/ruleEngine";
import type { CalendarConnection } from "./calendarAccountPort";

/** What this device keeps between visits. */
export interface StoragePort {
  /** Newest first. */
  list(): readonly SavedBundle[];
  /** Add the bundle, or replace the one with the same id. */
  save(bundle: SavedBundle): void;
  /** `null` until the user changes them. */
  loadReminderDefaults(): ReminderDefaults | null;
  saveReminderDefaults(defaults: ReminderDefaults): void;
  loadConnection(): CalendarConnection | null;
  /** `null` forgets it. */
  saveConnection(connection: CalendarConnection | null): void;
}
