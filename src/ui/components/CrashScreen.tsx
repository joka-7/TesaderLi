import { Component, type ReactNode } from "react";
import { BACKUP_MIME_TYPE, backupName, writeBackup } from "../../adapters/backupFile";
import type { AppData } from "../../domain/appData";
import { t } from "../../i18n";
import { saveFile } from "../handOver";

export interface CrashScreenProps {
  /** Read again from storage, for the backup. */
  readonly load: () => AppData;
  readonly children: ReactNode;
}

/** Instead of a blank page when a screen fails to draw. */
export class CrashScreen extends Component<CrashScreenProps, { readonly hasFailed: boolean }> {
  override state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  override render(): ReactNode {
    if (!this.state.hasFailed) return this.props.children;
    return (
      <main role="alert" className="mx-auto max-w-xl space-y-3 px-4 py-10">
        <h1 className="text-xl font-bold">{t.crash.title}</h1>
        <p>{t.crash.note}</p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            window.history.replaceState(null, "", "/"); // the screen that failed is kept there
            window.location.reload();
          }}
        >
          {t.crash.reopen}
        </button>
        <button
          type="button"
          className="btn-outline"
          onClick={() => saveFile(backupName(new Date()), BACKUP_MIME_TYPE, writeBackup(this.props.load()))}
        >
          {t.backup.save}
        </button>
      </main>
    );
  }
}
