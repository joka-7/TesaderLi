import type { ReactNode } from "react";
import { t } from "../../i18n";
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
        <span>{t.preferences.install}</span>
        <button type="button" className={ACTION} onClick={() => void install()}>
          {t.preferences.installAction}
        </button>
      </Row>
    );
  }
  return (
    <Row>
      <span className="py-3">
        {t.preferences.install}
        <span className="block text-sm text-muted">
          {state === "installed"
            ? t.preferences.installed
            : opensFiles()
              ? t.preferences.installApple
              : t.preferences.installByHand}
        </span>
      </span>
    </Row>
  );
}

export function AppLinks({ onOpenGuide }: { readonly onOpenGuide: () => void }) {
  return (
    <ul className="card divide-y divide-line py-0">
      <Row>
        <span>{t.preferences.guide}</span>
        <button type="button" className={ACTION} onClick={onOpenGuide}>
          {t.open}
        </button>
      </Row>
      <InstallRow />
      <Row>
        <span>{t.preferences.feedback}</span>
        <a href={FEEDBACK} className={ACTION}>
          {t.send}
        </a>
      </Row>
      <Row>
        <span>{t.preferences.privacy}</span>
        <a href="/privacy.html" className={ACTION}>
          {t.open}
        </a>
      </Row>
      <Row>
        <span>{t.preferences.maker}</span>
        <span className="flex gap-5">
          <a href={WEBSITE} target="_blank" rel="noreferrer" className={ACTION}>
            {t.preferences.website}
          </a>
          <a href={GITHUB} target="_blank" rel="noreferrer" className={ACTION}>
            GitHub
          </a>
        </span>
      </Row>
    </ul>
  );
}
