import type { Theme } from "../domain/appData";

/** The colours are in styles.css; without a choice they follow the device. */
export function showTheme(theme: Theme = "system"): void {
  if (theme === "system") delete document.documentElement.dataset["theme"];
  else document.documentElement.dataset["theme"] = theme;
}
