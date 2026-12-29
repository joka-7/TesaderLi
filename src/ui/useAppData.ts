/** Everything the app keeps, as the screens see it. */

import { useRef, useState } from "react";
import { mergeData, recordChanges, type AppData } from "../domain/appData";
import type { StoragePort } from "../ports/storagePort";

export type ChangeData = (change: (data: AppData) => AppData) => void;

export interface AppDataState {
  readonly data: AppData;
  readonly change: ChangeData;
  /** Take over what another device changed. Returns both together. */
  readonly absorb: (other: AppData) => AppData;
  /** The last change is only on the screen. */
  readonly saveFailed: boolean;
}

export function useAppData(storage: StoragePort): AppDataState {
  const [data, setData] = useState(() => storage.load());
  /** The newest state, for work that finishes after the render that started it. */
  const latest = useRef(data);
  const [saveFailed, setSaveFailed] = useState(false);

  function keep(next: AppData): AppData {
    latest.current = next;
    try {
      latest.current = storage.save(next);
      setSaveFailed(false);
    } catch (error) {
      console.error(error); // full or blocked storage: the change is still on the screen
      setSaveFailed(true);
    }
    setData(latest.current);
    return latest.current;
  }

  return {
    data,
    change(change) {
      const next = recordChanges(latest.current, change(latest.current), new Date());
      if (next !== latest.current) keep(next);
    },
    absorb: (other) => keep(mergeData(latest.current, other)),
    saveFailed,
  };
}
