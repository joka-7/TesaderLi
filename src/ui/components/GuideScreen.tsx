import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { israelNow } from "../../domain/dates";
import { lessonFor, type GuideAction, type GuideDevice, type Lesson, type LessonId } from "../../domain/guide";
import type { LinkedApp } from "../../domain/linkedApps";
import type { SavedBundle } from "../../domain/models";
import { DEFAULT_RULES } from "../../domain/ruleEngine";
import type { CalendarFilePort, CalendarLinkPort } from "../../ports/calendarExportPort";
import { t } from "../../i18n";
import { opensFiles } from "../handOver";
import { install, useInstallState } from "../install";
import { targetSelector, useGuideTarget } from "../useGuideTarget";
import { GuideCard, type GuideButton } from "./GuideCard";
import { GuideMenu } from "./GuideMenu";
import { HomeScreen } from "./HomeScreen";
import { ResultScreen } from "./ResultScreen";

const RING_GAP = 4;
/** Between the card and what it must not cover. */
const CARD_GAP = 24;
const nothing = (): void => undefined;

interface SampleProps {
  readonly lesson: Lesson;
  readonly hiddenApps: readonly LinkedApp[];
  readonly calendarLink: CalendarLinkPort;
  readonly calendarFile: CalendarFilePort;
}

/** The app's own screens on a made-up message. What changes stays in this component, and goes with it. */
function Sample({ lesson, hiddenApps, calendarLink, calendarFile }: SampleProps) {
  const [bundle, setBundle] = useState<SavedBundle>(lesson.found);
  const [isSorted, setIsSorted] = useState(lesson.message === undefined);
  if (!isSorted) {
    return (
      <HomeScreen
        draft={{ text: lesson.message ?? "", files: [] }}
        onDraftChange={nothing}
        bundles={[]}
        family={[]}
        onSubmit={async () => {
          setIsSorted(true);
          return undefined;
        }}
        onOpenBundle={nothing}
        onSync={null}
        onOpenSettings={nothing}
      />
    );
  }
  return (
    <ResultScreen
      bundle={bundle}
      unreadPages={0}
      message=""
      hiddenApps={hiddenApps}
      family={lesson.family}
      reminderDefaults={DEFAULT_RULES.reminders}
      calendarLink={calendarLink}
      calendarFile={calendarFile}
      calendarAccount={null}
      onUpdate={setBundle}
      onShoppingChange={(item) =>
        setBundle((now) => ({ ...now, shopping: now.shopping.map((s) => (s.id === item.id ? item : s)) }))
      }
      savedEventOf={() => undefined}
      onTakeChange={nothing}
      onKeepBoth={nothing}
      onOpen={nothing}
      onBack={nothing}
    />
  );
}

interface LessonRunProps extends SampleProps {
  readonly onFinished: () => void;
  readonly onAction: (action: GuideAction) => void;
  readonly onMenu: () => void;
  readonly onClose: () => void;
}

function LessonRun({ onFinished, onAction, onMenu, onClose, ...sample }: LessonRunProps) {
  const { lesson } = sample;
  const [index, setIndex] = useState(0);
  const step = lesson.steps[index];
  const box = useGuideTarget(step?.target);
  const card = useRef<HTMLDivElement>(null);
  const [cardHeight, setCardHeight] = useState(0);
  useLayoutEffect(() => setCardHeight(card.current?.firstElementChild?.clientHeight ?? 0), [index]);

  const isOver = step === undefined;
  useEffect(() => {
    if (isOver) onFinished();
    // Once, when the last step is done; the callback is a new one at every render.
  }, [isOver]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  /** Only the control of this step works, and no link leaves the page: the message is made up. */
  function hold(event: MouseEvent): void {
    const pressed = event.target as Element;
    if (step && pressed.closest(targetSelector(step.target)) && !pressed.closest("a, [data-file]")) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function onSampleClick(event: MouseEvent): void {
    hold(event);
    const pressed = event.target as Element;
    if (!step || !pressed.closest(targetSelector(step.target))) return;
    if (pressed.closest(step.kind === "press" ? "button" : "a")) setIndex(index + 1);
  }

  const room = cardHeight + CARD_GAP;
  const isAtTop = box !== null && box.top + box.height > window.innerHeight - room && box.top > room;
  const exit: GuideButton = { text: t.guide.exit, onClick: onClose };
  const { action } = lesson;
  const buttons: readonly GuideButton[] = step
    ? step.kind === "look"
      ? [{ text: t.guide.understood, onClick: () => setIndex(index + 1), isMain: true }, exit]
      : [exit]
    : [
        ...(action ? [{ text: action.label, onClick: () => onAction(action.does), isMain: true }] : []),
        { text: t.guide.more, onClick: onMenu },
        { text: t.guide.finished, onClick: onClose },
      ];
  return (
    <>
      <div onMouseDownCapture={hold} onClickCapture={onSampleClick}>
        <Sample {...sample} />
        <div style={{ height: room }} />
      </div>
      {box && (
        <div
          aria-hidden="true"
          className="guide-ring"
          style={{
            top: box.top - RING_GAP,
            left: box.left - RING_GAP,
            width: box.width + 2 * RING_GAP,
            height: box.height + 2 * RING_GAP,
          }}
        />
      )}
      <div ref={card}>
        <GuideCard
          text={step?.text ?? lesson.end}
          counter={step && lesson.steps.length > 1 ? t.guide.counter(index + 1, lesson.steps.length) : undefined}
          buttons={buttons}
          isAtTop={isAtTop}
        />
      </div>
    </>
  );
}

export interface GuideScreenProps {
  /** Left out for the list of lessons. */
  readonly lessonId: LessonId | undefined;
  readonly tried: readonly LessonId[];
  readonly isAiReady: boolean;
  readonly hiddenApps: readonly LinkedApp[];
  readonly calendarLink: CalendarLinkPort;
  readonly calendarFile: CalendarFilePort;
  readonly onTried: (id: LessonId) => void;
  readonly onOpenLesson: (id: LessonId | undefined) => void;
  readonly onOpenAi: () => void;
  readonly onOpenSettings: () => void;
  readonly onClose: () => void;
}

/** The hands-on guide. It gets nothing it could change: no data, no key, no way to store. */
export function GuideScreen({
  lessonId,
  tried,
  isAiReady,
  hiddenApps,
  calendarLink,
  calendarFile,
  onTried,
  onOpenLesson,
  onOpenAi,
  onOpenSettings,
  onClose,
}: GuideScreenProps) {
  const device: GuideDevice = {
    today: israelNow(new Date()).date,
    isApple: opensFiles(),
    install: useInstallState(),
    isAiReady,
  };
  const run: Readonly<Record<GuideAction, () => void>> = {
    ai: onOpenAi,
    settings: onOpenSettings,
    install: () => void install(),
  };
  const ports = { hiddenApps, calendarLink, calendarFile };
  if (!lessonId) {
    return (
      <>
        <Sample lesson={{ ...lessonFor("basics", device), message: "" }} {...ports} />
        <GuideMenu nameOf={(id) => lessonFor(id, device).name} tried={tried} onChoose={onOpenLesson} onClose={onClose} />
      </>
    );
  }
  return (
    <LessonRun
      key={lessonId}
      lesson={lessonFor(lessonId, device)}
      {...ports}
      onFinished={() => onTried(lessonId)}
      onAction={(action) => run[action]()}
      onMenu={() => onOpenLesson(undefined)}
      onClose={onClose}
    />
  );
}
