import { useEffect, useRef } from "react";
import { LESSON_IDS, type LessonId } from "../../domain/guide";
import { t } from "../../i18n";
import { Icon } from "./Icon";

export interface GuideMenuProps {
  readonly nameOf: (id: LessonId) => string;
  readonly tried: readonly LessonId[];
  readonly onChoose: (id: LessonId) => void;
  readonly onClose: () => void;
}

export function GuideMenu({ nameOf, tried, onChoose, onClose }: GuideMenuProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const shown = dialog.current;
    shown?.showModal();
    return () => shown?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="guide-menu"
      onCancel={(event) => {
        event.preventDefault(); // it leaves with the screen it is on
        onClose();
      }}
      className="m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-2xl border border-line bg-card p-4 text-ink backdrop:bg-black/45"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="guide-menu" className="text-lg font-bold">
          {t.guide.menu}
        </h2>
        <button type="button" onClick={onClose} aria-label={t.close} className="icon-btn -m-2 text-muted">
          <Icon name="close" />
        </button>
      </div>
      <ul className="mt-3 space-y-2">
        {LESSON_IDS.map((id) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => onChoose(id)}
              className="flex min-h-12 w-full items-center justify-between gap-3 rounded-[11px] border border-line px-3.5 py-2 text-start text-base font-medium"
            >
              {nameOf(id)}
              {tried.includes(id) && <span className="shrink-0 text-sm text-muted">{t.guide.tried}</span>}
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
