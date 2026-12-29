import type { SyncRecord } from "../domain/syncRecords";

export type CloudErrorCode =
  | "popup-blocked"
  | "not-completed"
  | "expired"
  | "offline"
  /** What is on this device was synced to another account before. */
  | "other-account"
  | "refused";

export class CloudError extends Error {
  readonly code: CloudErrorCode;
  readonly detail: string;

  constructor(code: CloudErrorCode, detail = "", options?: ErrorOptions) {
    super(detail ? `${code}: ${detail}` : code, options);
    this.name = "CloudError";
    this.code = code;
    this.detail = detail;
  }
}

/** The user's own storage, which their other devices also read. All methods reject with a {@link CloudError}. */
export interface CloudPort {
  /** Whether this device was connected before, even if signing in again is needed by now. */
  wasConnected(): boolean;
  /** The newest change that Drive is known to hold; `null` before the first sync. */
  syncedThrough(): string | null;
  noteSynced(through: string): void;
  /**
   * Get ready for a tap, and report the connected account's address now and
   * whenever it changes: `null` when signing in is needed. Returns how to stop.
   */
  watch(onAccount: (email: string | null) => void): () => void;
  /** May open a sign-in window, so call it directly from a tap. */
  connect(): Promise<void>;
  pull(): Promise<readonly SyncRecord[]>;
  push(records: readonly SyncRecord[]): Promise<void>;
  /** What is stored there stays. */
  disconnect(): Promise<void>;
  /** Remove everything this app stored there, and disconnect. */
  erase(): Promise<void>;
}
