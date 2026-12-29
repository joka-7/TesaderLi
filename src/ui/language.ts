import { DEFAULT_LANGUAGE, speak, t, type Language } from "../i18n";

/** The page itself in a language: which way it runs, and what the browser is told about it. */
export function showLanguage(language: Language = DEFAULT_LANGUAGE): void {
  speak(language);
  document.documentElement.lang = language;
  document.documentElement.dir = t.direction;
  document.title = t.appName;
}
