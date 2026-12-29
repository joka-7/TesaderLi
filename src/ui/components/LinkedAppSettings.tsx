import { LINKED_APPS, type LinkedApp } from "../../domain/linkedApps";
import { SettingsRow } from "./SettingsRow";

const APPS: Readonly<Record<LinkedApp, { readonly name: string; readonly what: string }>> = {
  kandone: { name: "KanDOne", what: "משימות" },
  azkavanu: { name: "אז קבענו", what: "שיעור או חברותא" },
  stepbylearn: { name: "StepByLearn", what: "תוכנית לימוד למבחן" },
  appmytrip: { name: "AppMyTrip", what: "תכנון טיול משפחתי" },
};

/** Keeps an English name from pulling the comma after it to its other side. */
const isolated = (name: string): string => `\u2068${name}\u2069`;

export interface LinkedAppSettingsProps {
  readonly hidden: readonly LinkedApp[];
  readonly onChange: (hidden: readonly LinkedApp[]) => void;
}

/** Which other apps the cards offer. */
export function LinkedAppSettings({ hidden, onChange }: LinkedAppSettingsProps) {
  const shown = LINKED_APPS.filter((app) => !hidden.includes(app));
  return (
    <SettingsRow
      title="שליחה לאפליקציות אחרות"
      summary={shown.length > 0 ? shown.map((app) => isolated(APPS[app].name)).join(", ") : "כבוי"}
    >
      <p className="text-sm text-muted">כפתור מופיע רק איפה שהוא מתאים. רק לחיצה עליו מעבירה את הפרטים, ובאפליקציה השנייה מאשרים לפני שמשהו נשמר.</p>
      <ul className="mt-1">
        {LINKED_APPS.map((app) => (
          <li key={app}>
            <label className="flex cursor-pointer items-center justify-between gap-3 py-2">
              <span>
                <bdi className="font-medium">{APPS[app].name}</bdi>
                <span className="block text-sm text-muted">{APPS[app].what}</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                className="check"
                checked={shown.includes(app)}
                onChange={() => onChange(shown.includes(app) ? [...hidden, app] : hidden.filter((h) => h !== app))}
              />
            </label>
          </li>
        ))}
      </ul>
    </SettingsRow>
  );
}
