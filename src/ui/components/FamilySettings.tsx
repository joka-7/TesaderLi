import { useState, type FormEvent } from "react";
import type { Child } from "../../domain/models";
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
      <h2 id="family" className="text-base font-bold">
        ילדים
      </h2>
      {family.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {family.map((child) => (
            <li key={child.id} className="flex items-center">
              <ChildTag childId={child.id} family={family} />
              <button
                type="button"
                aria-label={`הסרת ${child.name}`}
                onClick={() => onChange(family.filter(({ id }) => id !== child.id))}
                className="p-2 text-muted"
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
          aria-label="שם הילד או הילדה"
          placeholder="שם"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <button type="submit" disabled={!name.trim()} className="btn-outline w-auto disabled:opacity-50">
          הוספה
        </button>
      </form>
      <p className="mt-2 text-sm text-muted">
        השמות עוזרים לסדר כל אירוע לילד הנכון. הם נשלחים ל-AI יחד עם ההודעה.
      </p>
    </section>
  );
}
