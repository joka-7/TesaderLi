import { useState, type ReactNode } from "react";
import { Icon } from "./Icon";

export interface SettingsRowProps {
  readonly title: string;
  readonly summary: string;
  readonly isOpenAtFirst?: boolean;
  readonly children: ReactNode;
}

/** A part of the settings that opens in place. */
export function SettingsRow({ title, summary, isOpenAtFirst = false, children }: SettingsRowProps) {
  const [isOpen, setIsOpen] = useState(isOpenAtFirst);
  return (
    <div>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-3 py-3 text-start"
      >
        <span className="min-w-0">
          <span className="block text-base font-bold">{title}</span>
          <span className="block text-sm text-muted">{summary}</span>
        </span>
        <span className={`shrink-0 text-muted transition-transform ${isOpen ? "rotate-90" : "-rotate-90"}`}>
          <Icon name="forward" size={18} />
        </span>
      </button>
      {isOpen && <div className="pb-3">{children}</div>}
    </div>
  );
}
