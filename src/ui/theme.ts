import type { TextSize, Theme } from "../domain/appData";

/** The colours are in styles.css; without a choice they follow the device. */
export function showTheme(theme: Theme = "system"): void {
  if (theme === "system") delete document.documentElement.dataset["theme"];
  else document.documentElement.dataset["theme"] = theme;
}

/** Every size in the app is in rem, so the root's size scales them all. */
export function showTextSize(size: TextSize = "normal"): void {
  if (size === "normal") delete document.documentElement.dataset["textSize"];
  else document.documentElement.dataset["textSize"] = size;
}
