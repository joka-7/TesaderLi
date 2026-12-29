/** Where on the screen the control that the guide points at is. */

import { useEffect, useState } from "react";
import type { GuideTarget } from "../domain/guide";

const TICK_MS = 100;

export interface TargetBox {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

export const targetSelector = (target: GuideTarget): string => `[data-guide="${target}"]`;

function boxOf(element: Element): TargetBox {
  const { top, left, width, height } = element.getBoundingClientRect();
  return { top, left, width, height };
}

const isSame = (a: TargetBox | null, b: TargetBox | null): boolean =>
  a === b || (a !== null && b !== null && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height);

/** Brings the control into view when it comes up, and follows it while the page moves or changes under it. */
export function useGuideTarget(target: GuideTarget | undefined): TargetBox | null {
  const [box, setBox] = useState<TargetBox | null>(null);
  useEffect(() => {
    let shown: Element | null = null;
    function follow(): void {
      const element = target ? document.querySelector(targetSelector(target)) : null;
      if (element && element !== shown) element.scrollIntoView({ block: "center" });
      shown = element;
      const next = element && boxOf(element);
      setBox((now) => (isSame(now, next) ? now : next));
    }
    follow();
    const timer = window.setInterval(follow, TICK_MS);
    window.addEventListener("scroll", follow, { passive: true });
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("scroll", follow);
    };
  }, [target]);
  return box;
}
