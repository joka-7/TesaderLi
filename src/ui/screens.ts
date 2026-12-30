/** Which screen is open, kept in the browser's history so the phone's back button works. */

import { useEffect, useState } from "react";
import type { LessonId } from "../domain/guide";

export type Screen =
  | { readonly name: "home" }
  | { readonly name: "setup" }
  /** Every message's shopping together. */
  | { readonly name: "shopping" }
  /** Writing an event, a task or an item without a message. */
  | { readonly name: "add"; readonly isItem?: boolean }
  | { readonly name: "settings"; /** Opened to choose the AI. */ readonly isForAi?: boolean }
  /** Without a lesson, the list of them. */
  | { readonly name: "guide"; readonly lessonId?: LessonId }
  /** Holds the question itself: a phone may drop this page while the chat app is open. */
  | { readonly name: "chat"; readonly question: string; readonly fileNames: readonly string[] }
  | {
      readonly name: "result";
      readonly bundleId: string;
      readonly unreadPages: number;
      /** The event or task to bring into view. */
      readonly itemId?: string;
    };

const HOME: Screen = { name: "home" };

function currentScreen(): Screen {
  const state = window.history.state as { screen?: Screen } | null;
  return state?.screen ?? HOME;
}

/** Open a screen. Home is always the one step back, wherever this is called from. */
export function pushScreen(screen: Screen): void {
  if (currentScreen().name === "home") window.history.pushState({ screen }, "");
  else window.history.replaceState({ screen }, "");
}

export interface Screens {
  readonly screen: Screen;
  readonly open: (screen: Screen) => void;
  readonly goHome: () => void;
}

export function useScreens(): Screens {
  const [screen, setScreen] = useState(currentScreen);

  useEffect(() => {
    const sync = (): void => setScreen(currentScreen());
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  return {
    screen,
    open(next) {
      pushScreen(next);
      setScreen(next);
      window.scrollTo(0, 0);
    },
    goHome() {
      if (currentScreen().name !== "home") window.history.back();
    },
  };
}
