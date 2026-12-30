import type { ReactNode } from "react";
import { t } from "../../i18n";
import { Icon } from "./Icon";

export interface PageProps {
  readonly title: string;
  /** A picture beside the title. */
  readonly logo?: string;
  readonly onBack?: () => void;
  /** Beside the title, at the far end of the bar. */
  readonly action?: ReactNode;
  /** Pinned to the bottom of the screen. */
  readonly footer?: ReactNode;
  readonly children: ReactNode;
}

export function Page({ title, logo, onBack, action, footer, children }: PageProps) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <header className="flex min-h-[62px] items-center gap-1 bg-bar px-4 pt-[env(safe-area-inset-top)] text-white">
        {onBack && (
          <button type="button" onClick={onBack} aria-label={t.back} className="icon-btn -ms-2">
            <Icon name="back" />
          </button>
        )}
        {logo && <img src={logo} alt="" width={40} height={40} className="me-2 rounded-lg" />}
        <h1 tabIndex={-1} className="flex-1 text-xl font-bold outline-none">{title}</h1>
        {action}
      </header>
      <main className="flex-1">{children}</main>
      {footer && (
        <footer className="sticky bottom-0 border-t border-line bg-card px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {footer}
        </footer>
      )}
    </div>
  );
}
