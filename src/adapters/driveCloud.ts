/** Sync through the user's own Google Drive: a hidden folder that only this app can read. */

import { createDriveSync, createPendingTracker, DriveSyncError, type DriveSyncOptions } from "@joka-07/drive-sync";
import type { SyncRecord } from "../domain/syncRecords";
import { CloudError, type CloudErrorCode, type CloudPort } from "../ports/cloudPort";

const COLLECTION = "records";
const CONNECTED_KEY = "tesaderli.drive.connected";
const THROUGH_KEY = "tesaderli.drive.through";

const CODES: Readonly<Record<string, CloudErrorCode>> = {
  popup_failed_to_open: "popup-blocked",
  popup_closed: "not-completed",
  access_denied: "not-completed",
  "signed-out": "expired",
  "gis-load-failed": "offline",
  offline: "offline",
};

function translate(error: unknown): CloudError {
  if (error instanceof CloudError) return error;
  if (error instanceof DriveSyncError) {
    const code = CODES[error.code] ?? (error.status === 401 ? "expired" : "refused");
    return new CloudError(code, code === "refused" ? error.message : "", { cause: error });
  }
  return new CloudError("refused", "", { cause: error });
}

async function translated<T>(work: Promise<T>): Promise<T> {
  try {
    return await work;
  } catch (error) {
    throw translate(error);
  }
}

export interface DriveCloudOptions extends Partial<DriveSyncOptions> {
  readonly clientId: string;
}

export function driveCloud(options: DriveCloudOptions): CloudPort {
  const { storage = localStorage } = options;
  const owner = createPendingTracker({ keyPrefix: "tesaderli.drive.pending", ownerKey: "tesaderli.drive.owner", storage });
  const drive = createDriveSync({
    filePrefix: "tesaderli-",
    lockName: "tesaderli-drive-write",
    storageKeys: { session: "tesaderli.drive.session", device: "tesaderli.drive.device" },
    fetchImpl: (...args) => fetch(...args),
    storage,
    ...options,
  });

  return {
    syncedThrough: () => storage?.getItem(THROUGH_KEY) ?? null,
    noteSynced: (through) => storage?.setItem(THROUGH_KEY, through),
    wasConnected: () => storage?.getItem(CONNECTED_KEY) === "1",
    watch: (onAccount) => drive.onAuthChange((user) => onAccount(user && !owner.ownedByAnother(user.uid) ? user.email : null)),
    connect: () =>
      translated(
        (async () => {
          const user = await drive.signInWithGoogle();
          if (owner.ownedByAnother(user.uid)) {
            await drive.signOut();
            throw new CloudError("other-account");
          }
          owner.writeDataOwner(user.uid);
          storage?.setItem(CONNECTED_KEY, "1");
        })(),
      ),
    pull: async () => (await translated(drive.pullCollection<SyncRecord>(COLLECTION)))?.items ?? [],
    async push(records) {
      const landed = drive.upsertMany(COLLECTION, [...records]);
      await Promise.all([translated(landed), drive.flush()]);
    },
    async disconnect() {
      storage?.removeItem(CONNECTED_KEY);
      storage?.removeItem(THROUGH_KEY);
      // The owner stays noted: what is here must not end up in another account later.
      await translated(drive.signOut());
    },
    async erase() {
      await translated(drive.deleteAllSyncedData());
      storage?.removeItem(CONNECTED_KEY);
      storage?.removeItem(THROUGH_KEY);
      owner.clearLocalSyncState([]);
    },
  };
}
