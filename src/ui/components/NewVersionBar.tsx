import { t } from "../../i18n";

export function NewVersionBar({ onOpen }: { readonly onOpen: () => void }) {
  return (
    <div
      role="status"
      className="mx-auto flex max-w-xl items-center justify-between gap-3 bg-note px-4 pt-[env(safe-area-inset-top)] font-medium"
    >
      {t.app.newVersion}
      <button type="button" onClick={onOpen} className="-me-2 min-h-11 shrink-0 px-2 font-bold text-accent">
        {t.app.update}
      </button>
    </div>
  );
}
