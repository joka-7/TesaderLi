/** Keeps this device and the user's Drive the same while they are connected. */

import { useEffect, useRef, useState } from "react";
import { latestChange } from "../domain/changeTimes";
import { fromRecords, recordsToSend } from "../domain/syncRecords";
import { CloudError, type CloudPort } from "../ports/cloudPort";
import { errorText, type ErrorText } from "./errorText";
import type { AppDataState } from "./useAppData";

/** Typing and ticking come in bursts; one upload is enough for them. */
const DELAY_MS = 2000;

export interface CloudSync {
  /** The connected account's address; `null` when not connected, or when signing in again is needed. */
  readonly email: string | null;
  /** Connected before, whether or not signing in again is needed. */
  readonly isOn: boolean;
  /** Google lets the app in for an hour at a time. */
  readonly needsSignIn: boolean;
  /** Something here is not in Drive yet. */
  readonly isBehind: boolean;
  readonly isBusy: boolean;
  /** When it last worked, since the app was opened. */
  readonly syncedAt: Date | null;
  readonly problem: ErrorText | null;
  /** Load what the sign-in window needs, ahead of the tap. */
  readonly prepare: () => void;
  /** Connect if needed, and sync. Call it directly from a tap. */
  readonly sync: () => Promise<void>;
  readonly disconnect: () => Promise<void>;
  readonly erase: () => Promise<void>;
}

/** `null` when this copy of the app was built without a Google client id. */
export function useCloudSync(cloud: CloudPort | null, { data, absorb }: AppDataState): CloudSync | null {
  const [isWatching, setIsWatching] = useState(() => cloud?.wasConnected() ?? false);
  const [isOn, setIsOn] = useState(isWatching);
  /** `undefined` until it is known. */
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [isBusy, setIsBusy] = useState(false);
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);
  const [problem, setProblem] = useState<ErrorText | null>(null);
  /** The newest change that is known to be in Drive too. */
  const [syncedThrough, setSyncedThrough] = useState(() => cloud?.syncedThrough() ?? null);
  const running = useRef(false);

  useEffect(() => (isWatching ? cloud?.watch(setEmail) : undefined), [cloud, isWatching]);

  const newest = latestChange(data);
  const isBehind = isOn && newest > (syncedThrough ?? "");
  // Once on opening too, for what other devices changed.
  const isDue = Boolean(email) && isOn && (syncedAt === null || isBehind);

  async function run(work: () => Promise<void>): Promise<void> {
    if (running.current) return;
    running.current = true;
    setIsBusy(true);
    setProblem(null);
    try {
      await work();
    } catch (error) {
      console.error(error);
      setProblem(errorText(error));
    } finally {
      running.current = false;
      setIsBusy(false);
    }
  }

  async function exchange(port: CloudPort): Promise<void> {
    try {
      const held = await port.pull();
      const merged = absorb(fromRecords(held));
      const records = recordsToSend(merged, held);
      if (records.length > 0) await port.push(records);
      const through = latestChange(merged);
      port.noteSynced(through);
      setSyncedThrough(through);
      setSyncedAt(new Date());
    } catch (error) {
      // The next tap signs in again.
      if (error instanceof CloudError && error.code === "expired") setEmail(null);
      throw error;
    }
  }

  useEffect(() => {
    if (!cloud || !isDue || problem) return undefined;
    const timer = setTimeout(() => void run(() => exchange(cloud)), syncedAt === null ? 0 : DELAY_MS);
    return () => clearTimeout(timer);
    // `newest` restarts the wait at every change; the functions read the newest state themselves.
  }, [cloud, isDue, newest, problem, syncedAt]);

  // What another device changed shows up when the app is brought back.
  useEffect(() => {
    if (!cloud || !email || !isOn) return undefined;
    const look = (): void => {
      if (document.visibilityState === "visible") void run(() => exchange(cloud));
    };
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [cloud, email, isOn]);

  if (!cloud) return null;

  function forget(): void {
    setIsOn(false);
    setSyncedAt(null);
    setSyncedThrough(null);
  }

  return {
    email: email ?? null,
    isOn,
    needsSignIn: isOn && email === null,
    isBehind,
    isBusy,
    syncedAt,
    problem,
    prepare: () => setIsWatching(true),
    sync: () =>
      run(async () => {
        if (!email || !isOn) await cloud.connect();
        setIsOn(true);
        await exchange(cloud);
      }),
    disconnect: () =>
      run(async () => {
        forget();
        await cloud.disconnect();
      }),
    erase: () =>
      run(async () => {
        await cloud.erase();
        forget();
      }),
  };
}
