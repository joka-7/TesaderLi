export interface ChoicesProps<T extends string> {
  /** What is being chosen, for screen readers. */
  readonly label: string;
  readonly options: readonly { readonly value: T; readonly text: string }[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  /** Outlined when on, where a filled button would compete with the screen's main action. */
  readonly isQuiet?: boolean;
  /** One bar cut into equal parts, as in the settings. */
  readonly isSegmented?: boolean;
}

/** A row of buttons of which one is on. */
export function Choices<T extends string>({ label, options, value, onChange, isQuiet = false, isSegmented = false }: ChoicesProps<T>) {
  if (isSegmented) {
    return (
      <div role="group" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-page p-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className={`min-h-10 rounded-full px-2 ${option.value === value ? "bg-action font-bold text-white" : "text-muted"}`}
          >
            {option.text}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`min-h-10 rounded-full border px-4 ${
            option.value !== value
              ? "border-line bg-card"
              : isQuiet
                ? "border-accent font-bold text-accent ring-1 ring-accent"
                : "border-action bg-action font-medium text-white"
          }`}
        >
          {option.text}
        </button>
      ))}
    </div>
  );
}
