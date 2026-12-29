/** The backup is the stored data as it is. The AI key and Google's sign-in are kept elsewhere, so they can't be in it. */

import { israelNow } from "../domain/dates";
import type { AppData } from "../domain/appData";
import { readAppData } from "../domain/storedData";

export const BACKUP_MIME_TYPE = "application/json";
/** Far more than a real backup holds. */
const MAX_BYTES = 10_000_000;

export function backupName(now: Date): string {
  return `tesaderli-backup-${israelNow(now).date}.json`;
}

export function writeBackup(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

/** `undefined` when the file isn't a backup of this app. */
export async function readBackup(file: File): Promise<AppData | undefined> {
  if (file.size > MAX_BYTES) return undefined;
  try {
    return readAppData(JSON.parse(await file.text()));
  } catch {
    return undefined;
  }
}
