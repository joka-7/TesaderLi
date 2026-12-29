import type { AppData } from "../domain/appData";
import type { GuideProgress } from "../domain/guide";
import type { CalendarConnection } from "./calendarAccountPort";

/** What this device keeps between visits. */
export interface StoragePort {
  load(): AppData;
  /** Merged with what another open copy of the app stored meanwhile. Returns what is stored now. */
  save(data: AppData): AppData;
  loadConnection(): CalendarConnection | null;
  /** `null` forgets it. */
  saveConnection(connection: CalendarConnection | null): void;
  loadGuide(): GuideProgress;
  saveGuide(progress: GuideProgress): void;
  /** Everything, the AI key and the settings of other parts included. */
  clear(): void;
}
