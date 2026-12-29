/**
 * The app's own words, in the language that was chosen. What comes from a message
 * is never translated here.
 */

import { en } from "./en";
import { fr } from "./fr";
import { he, type Texts } from "./he";

export { INSTALLED_NAME, isolated } from "./isolated";
export type { Texts };

/** Each under its own name, so that whoever landed in the wrong one finds the way back. */
export const LANGUAGES = [
  { value: "he", text: "עברית" },
  { value: "en", text: "English" },
  { value: "fr", text: "Français" },
] as const;
export type Language = (typeof LANGUAGES)[number]["value"];

/** Until another one is chosen, whatever the device is set to. */
export const DEFAULT_LANGUAGE: Language = "he";

const ALL: Readonly<Record<Language, Texts>> = { he, en, fr };

/** The texts in use. Read it while rendering or answering a tap, never at the top of a module. */
export let t: Texts = ALL[DEFAULT_LANGUAGE];

/** Everything read from `t` after this is in `language`. */
export function speak(language: Language = DEFAULT_LANGUAGE): void {
  t = ALL[language];
}

export const isLanguage = (value: unknown): value is Language => LANGUAGES.some((language) => language.value === value);
