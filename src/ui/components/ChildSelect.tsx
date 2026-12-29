import type { Child } from "../../domain/models";
import { t } from "../../i18n";

export interface ChildSelectProps {
  readonly value: string;
  readonly family: readonly Child[];
  readonly onChange: (childId: string) => void;
}

/** Whom an item is about, inside a form. Nothing to choose from: nothing shown. */
export function ChildSelect({ value, family, onChange }: ChildSelectProps) {
  if (family.length === 0) return null;
  return (
    <label className="block">
      <span className="text-sm text-muted">{t.event.whose}</span>
      <select className="field" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t.event.unmarked}</option>
        {family.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
