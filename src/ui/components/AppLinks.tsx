import type { ReactNode } from "react";
import { opensFiles } from "../handOver";
import { install, useInstallState } from "../install";

const FEEDBACK = "mailto:joka.dev.7@gmail.com?subject=TesaderLi";
const WEBSITE = "https://jk-dev-7.vercel.app";
const GITHUB = "https://github.com/joka-7";

const ACTION = "shrink-0 py-3 font-bold text-accent";

function Row({ children }: { readonly children: ReactNode }) {
  return <li className="flex items-center justify-between gap-3">{children}</li>;
}

function InstallRow() {
  const state = useInstallState();
  if (state === "offered") {
    return (
      <Row>
        <span>התקנה במסך הבית</span>
        <button type="button" className={ACTION} onClick={() => void install()}>
          התקנה
        </button>
      </Row>
    );
  }
  return (
    <Row>
      <span className="py-3">
        התקנה במסך הבית
        <span className="block text-sm text-muted">
          {state === "installed"
            ? "האפליקציה מותקנת."
            : opensFiles()
              ? 'ב-Safari: כפתור השיתוף, ואז "הוסף למסך הבית".'
              : 'בתפריט של הדפדפן: "התקנת האפליקציה" או "הוספה למסך הבית".'}
        </span>
      </span>
    </Row>
  );
}

export function AppLinks({ onOpenGuide }: { readonly onOpenGuide: () => void }) {
  return (
    <ul className="card divide-y divide-line py-0">
      <Row>
        <span>הדרכה קצרה</span>
        <button type="button" className={ACTION} onClick={onOpenGuide}>
          פתיחה
        </button>
      </Row>
      <InstallRow />
      <Row>
        <span>משוב במייל</span>
        <a href={FEEDBACK} className={ACTION}>
          שליחה
        </a>
      </Row>
      <Row>
        <span>פרטיות</span>
        <a href="/privacy.html" className={ACTION}>
          פתיחה
        </a>
      </Row>
      <Row>
        <span>של מי האפליקציה</span>
        <span className="flex gap-5">
          <a href={WEBSITE} target="_blank" rel="noreferrer" className={ACTION}>
            האתר
          </a>
          <a href={GITHUB} target="_blank" rel="noreferrer" className={ACTION}>
            GitHub
          </a>
        </span>
      </Row>
    </ul>
  );
}
