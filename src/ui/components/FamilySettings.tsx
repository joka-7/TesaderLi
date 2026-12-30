import { useState, type FormEvent } from "react";
import type { Child } from "../../domain/models";
import { t } from "../../i18n";
import { ChildTag } from "./ChildTag";
import { Icon } from "./Icon";

export interface FamilySettingsProps {
  readonly family: readonly Child[];
  readonly onChange: (family: readonly Child[]) => void;
}

export function FamilySettings({ family, onChange }: FamilySettingsProps) {
  const [name, setName] = useState("");

  function add(submitted: FormEvent): void {
    submitted.preventDefault();
    const trimmed = name.trim();
    if (trimmed && !family.some((child) => child.name === trimmed)) {
      onChange([...family, { id: crypto.randomUUID(), name: trimmed }]);
    }
    setName("");
  }

  return (
    <section aria-labelledby="family" className="card">
      <h3 id="family" className="text-base font-bold">
        {t.preferences.family}
      </h3>
      {family.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {family.map((child) => (
            <li key={child.id} className="flex items-center rounded-full border border-line ps-3">
              <ChildTag childId={child.id} family={family} />
              <button
                type="button"
                aria-label={t.remove(child.name)}
                onClick={() => onChange(family.filter(({ id }) => id !== child.id))}
                className="icon-btn text-muted"
              >
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="mt-2 flex gap-2">
        <input
          className="field min-w-0 flex-1"
          aria-label={t.preferences.childName}
          placeholder={t.preferences.name}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <button type="submit" disabled={!name.trim()} className="btn-outline w-auto disabled:opacity-50">
          {t.add}
        </button>
      </form>
      <p className="mt-2 text-sm text-muted">{t.preferences.familyNote}</p>
    </section>
  );
}
