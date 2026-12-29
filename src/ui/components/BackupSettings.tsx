import { useState, type ChangeEvent } from "react";
import { BACKUP_MIME_TYPE, backupName, readBackup, writeBackup } from "../../adapters/backupFile";
import type { AppData } from "../../domain/appData";
import { t } from "../../i18n";
import { saveFile } from "../handOver";
import { Alert } from "./Alert";

export interface BackupSettingsProps {
  readonly data: AppData;
  readonly onRestore: (backup: AppData) => void;
}

export function BackupSettings({ data, onRestore }: BackupSettingsProps) {
  const [outcome, setOutcome] = useState<"restored" | "unreadable" | null>(null);

  async function restore(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const [file] = event.target.files ?? [];
    event.target.value = ""; // so the same file can be picked again
    if (!file) return;
    const backup = await readBackup(file);
    if (backup) onRestore(backup);
    setOutcome(backup ? "restored" : "unreadable");
  }

  return (
    <section aria-labelledby="backup" className="card">
      <h2 id="backup" className="text-base font-bold">
        {t.backup.title}
      </h2>
      <p className="mt-0.5 text-sm text-muted">
        {t.backup.note}
      </p>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          className="btn-outline px-2"
          onClick={() => saveFile(backupName(new Date()), BACKUP_MIME_TYPE, writeBackup(data))}
        >
          {t.backup.save}
        </button>
        <label className="btn-outline cursor-pointer px-2 has-focus-visible:outline-2 has-focus-visible:outline-accent">
          {t.backup.restore}
          <input type="file" accept="application/json,.json" className="sr-only" onChange={(event) => void restore(event)} />
        </label>
      </div>
      {outcome === "restored" && (
        <p role="status" className="mt-2 text-sm font-medium text-accent">
          {t.backup.restored}
        </p>
      )}
      {outcome === "unreadable" && <Alert text={t.backup.unreadable} />}
    </section>
  );
}
