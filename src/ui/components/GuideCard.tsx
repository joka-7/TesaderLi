import { t } from "../../i18n";

export interface GuideButton {
  readonly text: string;
  readonly onClick: () => void;
  readonly isMain?: boolean;
}

export interface GuideCardProps {
  readonly text: string;
  /** "1 מתוך 3" */
  readonly counter?: string | undefined;
  readonly buttons: readonly GuideButton[];
  readonly isAtTop?: boolean;
}

/** One short instruction, over whichever screen it is about. */
export function GuideCard({ text, counter, buttons, isAtTop = false }: GuideCardProps) {
  return (
    <section
      aria-label={t.guide.label}
      className={`fixed inset-x-3 z-50 mx-auto max-w-lg rounded-2xl border border-line bg-card px-4 py-3.5 shadow-xl ${isAtTop ? "top-[max(0.75rem,env(safe-area-inset-top))]" : "bottom-[max(1rem,env(safe-area-inset-bottom))]"}`}
    >
      <div role="status">
        {counter && <p className="text-sm text-muted">{counter}</p>}
        <p className="text-[17px] leading-snug font-bold">{text}</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {buttons.map(({ text: label, onClick, isMain }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className={`min-h-11 rounded-[11px] border px-4 font-bold ${isMain ? "border-transparent bg-action text-white" : "border-line text-accent"}`}
          >
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
