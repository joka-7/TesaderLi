import { useEffect } from "react";
import { t } from "../../i18n";

/** Long enough to notice, also with a screen reader. */
const SHOWN_MS = 10_000;

export interface UndoBarProps {
  readonly onUndo: () => void;
  readonly onClose: () => void;
}

export function UndoBar({ onUndo, onClose }: UndoBarProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [onClose]);
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-28 z-30 mx-auto flex max-w-lg items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-1 shadow-xl"
    >
      {t.undo.removed}
      <button type="button" onClick={onUndo} className="min-h-11 px-2 font-bold text-accent">
        {t.undo.undo}
      </button>
    </div>
  );
}
