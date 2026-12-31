import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { bundleCaption, tasksLeftLabel } from "../../domain/labels";
import type { Child, SavedBundle } from "../../domain/models";
import { searchBundles } from "../../domain/search";
import { shekels, totalOf } from "../../domain/shopping";
import type { ExtractionInput } from "../../ports/extractorPort";
import { t } from "../../i18n";
import { errorText, type ErrorText } from "../errorText";
import { Alert } from "./Alert";
import { Icon, type IconProps } from "./Icon";
import { Page } from "./Page";
import { UpcomingList } from "./UpcomingList";

/** Older ones wait behind a button. */
const FIRST_SHOWN = 10;

const PICKERS: readonly {
  readonly name: "image" | "camera" | "pdf";
  readonly icon: IconProps["name"];
  readonly accept: string;
  readonly camera?: true;
}[] = [
  { name: "image", icon: "image", accept: "image/*" },
  { name: "camera", icon: "camera", accept: "image/*", camera: true },
  { name: "pdf", icon: "pdf", accept: "application/pdf" },
];

export interface HomeScreenProps {
  readonly draft: ExtractionInput;
  readonly onDraftChange: (draft: ExtractionInput) => void;
  readonly bundles: readonly SavedBundle[];
  /** Resolves once the next screen is open, or with a line to show here. */
  readonly onSubmit: (draft: ExtractionInput, signal: AbortSignal) => Promise<string | undefined>;
  readonly family: readonly Child[];
  readonly onOpenBundle: (id: string, itemId?: string) => void;
  /** Changes wait for the person to sign in to Drive again; `null` when nothing waits. */
  readonly onSync: (() => void) | null;
  readonly onOpenSettings: () => void;
  /** The names of the services with a key, and the chat used without one. Left out in the guide. */
  readonly ai?: { readonly keys: readonly string[]; readonly chat: string | null; readonly onSettings: () => void };
  readonly onAskOutside?: (draft: ExtractionInput) => void;
  /** Both left out in the guide. */
  readonly onOpenShopping?: () => void;
  readonly onAddByHand?: () => void;
}

export function HomeScreen({
  draft,
  onDraftChange,
  bundles,
  family,
  onSubmit,
  onOpenBundle,
  onSync,
  onOpenSettings,
  ai,
  onAskOutside,
  onOpenShopping,
  onAddByHand,
}: HomeScreenProps) {
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [isAllShown, setIsAllShown] = useState(false);
  const found = searchBundles(bundles, query);
  const listed = isAllShown || query.trim() ? found : found.slice(0, FIRST_SHOWN);
  const toBuy = bundles.flatMap((bundle) => bundle.shopping.filter((item) => !item.bought));
  const { cost, isEstimate, unpriced } = totalOf(toBuy);
  const [problem, setProblem] = useState<ErrorText | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const isEmpty = !draft.text.trim() && draft.files.length === 0;

  async function submit(): Promise<void> {
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setProblem(null);
    try {
      const message = await onSubmit({ text: draft.text.trim(), files: draft.files }, controller.signal);
      if (message) setProblem({ text: message, detail: "" });
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error(error);
        setProblem(errorText(error));
      }
    } finally {
      setBusy(false);
    }
  }

  function addFiles(event: ChangeEvent<HTMLInputElement>): void {
    const files = [...(event.target.files ?? [])];
    event.target.value = ""; // so the same file can be picked again after removing it
    if (files.length > 0) onDraftChange({ ...draft, files: [...draft.files, ...files] });
  }

  return (
    <Page
      title={t.appName}
      logo="/icons/pwa-192x192.png"
      action={
        <button type="button" onClick={onOpenSettings} aria-label={t.settings} className="icon-btn -me-2">
          <Icon name="settings" />
        </button>
      }
    >
      {onSync && (
        <div className="flex items-center justify-between gap-3 bg-note px-4 text-sm">
          {t.home.unsynced}
          <button type="button" onClick={onSync} className="-me-2 min-h-11 px-2 font-bold text-accent">
            {t.home.sync}
          </button>
        </div>
      )}
      <div className="space-y-3 px-4 py-4">
        {ai &&
          (ai.keys.length > 0 ? (
            <p className="px-1 text-sm text-muted">{t.home.withKey(ai.keys.join(", "))}</p>
          ) : (
            <div role="status" className="flex items-center justify-between gap-3 rounded-2xl bg-note px-3 py-1.5 text-sm">
              <span>{ai.chat ? t.home.noKeyChat(ai.chat) : t.home.noKey}</span>
              <button type="button" onClick={ai.onSettings} className="min-h-11 shrink-0 px-1 font-bold text-accent">
                {t.home.toSettings}
              </button>
            </div>
          ))}

        <div className="card">
          <div className="mb-2 flex items-center justify-between gap-3">
            <label htmlFor="message" className="text-lg leading-tight font-bold">
              {t.home.question}
            </label>
            {onAddByHand && !busy && (
              <button type="button" onClick={onAddByHand} className="-my-2 min-h-11 shrink-0 text-sm font-medium text-accent">
                {t.home.addByHand}
              </button>
            )}
          </div>
          <textarea
            id="message"
            rows={6}
            value={draft.text}
            onChange={(event) => onDraftChange({ ...draft, text: event.target.value })}
            placeholder={t.home.placeholder}
            disabled={busy}
            className="field block resize-none placeholder:text-muted"
          />

        <div className="my-3 grid grid-cols-3 gap-2">
          {PICKERS.map(({ name, icon, accept, camera }) => (
            <label
              key={name}
              className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-line text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-accent"
            >
              <span className="text-accent">
                <Icon name={icon} size={18} />
              </span>
              {name === "pdf" ? "PDF" : t.home[name]}
              <input
                type="file"
                accept={accept}
                multiple={!camera}
                {...(camera ? { capture: "environment" as const } : {})}
                disabled={busy}
                onChange={addFiles}
                className="sr-only"
              />
            </label>
          ))}
        </div>

        {draft.files.length > 0 && (
          <ul className="mb-3 space-y-1.5" aria-label={t.home.files}>
            {draft.files.map((file, index) => (
              <li key={`${file.name}-${file.lastModified}-${index}`} className="card flex items-center gap-2 py-1.5">
                <span dir="auto" className="own-text min-w-0 flex-1 truncate">
                  {file.name}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={t.remove(file.name)}
                  onClick={() => onDraftChange({ ...draft, files: draft.files.filter((f) => f !== file) })}
                  className="icon-btn -me-2 text-muted"
                >
                  <Icon name="close" size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <button type="button" data-guide="sort" className="btn" disabled={busy || isEmpty} onClick={() => void submit()}>
          {busy ? t.home.reading : t.sort}
        </button>
        {onAskOutside && !busy && (
          <button
            type="button"
            className="btn-outline mt-2 disabled:opacity-50"
            disabled={isEmpty}
            onClick={() => onAskOutside({ text: draft.text.trim(), files: draft.files })}
          >
            {t.home.askOutside}
          </button>
        )}
        {busy && (
          <button
            type="button"
            className="mt-1 w-full py-2 font-medium text-accent"
            onClick={() => request.current?.abort()}
          >
            {t.cancel}
          </button>
        )}
        {problem && <Alert {...problem} />}
        </div>

        {onOpenShopping && toBuy.length > 0 && (
          <button type="button" onClick={onOpenShopping} className="card flex min-h-13 w-full items-center justify-between gap-3 text-start">
            <span className="text-base font-bold">{t.home.shoppingList(toBuy.length)}</span>
            {unpriced < toBuy.length && (
              <span className="text-sm text-muted">{isEstimate ? t.shopping.about(shekels(cost)) : shekels(cost)}</span>
            )}
          </button>
        )}

        <UpcomingList bundles={bundles} family={family} onOpen={onOpenBundle} />

        {bundles.length > 0 && (
          <section aria-labelledby="previous" className="card">
            <h2 id="previous" className="mb-2 text-lg font-bold">
              {t.home.previous}
            </h2>
            {bundles.length > 1 && (
              <input
                type="search"
                className="field"
                aria-label={t.home.search}
                placeholder={t.home.search}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            )}
            {found.length === 0 && <p className="py-2 text-muted">{t.home.noMatches}</p>}
            <ul className="divide-y divide-line">
              {listed.map((bundle) => (
                <li key={bundle.id}>
                  <button
                    type="button"
                    onClick={() => onOpenBundle(bundle.id)}
                    className="flex w-full items-center justify-between gap-3 py-3 text-start"
                  >
                    <span className="min-w-0">
                      <span dir="auto" className="own-text block truncate text-base font-bold">
                        {bundle.title}
                      </span>
                      <span className="block text-sm text-muted">{bundleCaption(bundle, new Date())}</span>
                    </span>
                    <span className="shrink-0 text-sm text-muted">{tasksLeftLabel(bundle)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {listed.length < found.length && (
              <button type="button" onClick={() => setIsAllShown(true)} className="mt-1 w-full py-2.5 font-medium text-accent">
                {t.home.showAll}
              </button>
            )}
          </section>
        )}
        <p className="text-sm text-muted">
          {t.home.shareHint}{" "}
          <a href={t.privacyUrl} className="font-medium whitespace-nowrap text-accent">
            {t.home.privacy}
          </a>
        </p>
      </div>
    </Page>
  );
}
