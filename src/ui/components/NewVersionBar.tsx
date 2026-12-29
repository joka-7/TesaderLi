export function NewVersionBar({ onOpen }: { readonly onOpen: () => void }) {
  return (
    <div
      role="status"
      className="mx-auto flex max-w-xl items-center justify-between gap-3 bg-note px-4 pt-[env(safe-area-inset-top)] font-medium"
    >
      יש גרסה חדשה של האפליקציה
      <button type="button" onClick={onOpen} className="-me-2 min-h-11 px-2 font-bold text-accent">
        עדכון
      </button>
    </div>
  );
}
