import { EXTERNAL_CHAT_PROVIDERS, type ExternalChatProviderId } from "modeldispatcher-browser-agent";
import { PasteExternalReply } from "modeldispatcher-react-ui";
import { useState } from "react";
import { chatOpening, copyText } from "../../adapters/externalChat";
import { t } from "../../i18n";
import { errorText, type ErrorText } from "../errorText";
import { Alert } from "./Alert";
import { Page } from "./Page";

export interface ChatScreenProps {
  /** `null`: chosen here, each time. */
  readonly favorite: ExternalChatProviderId | null;
  readonly question: string;
  readonly fileNames: readonly string[];
  /** Throws an `ExtractionError` when the pasted reply can't be used; returns a line to show, if any. */
  readonly onReply: (reply: string) => string | undefined;
  readonly onChangeChat: () => void;
  readonly onBack: () => void;
}

export function ChatScreen(props: ChatScreenProps) {
  const [picked, setPicked] = useState<ExternalChatProviderId | null>(null);
  const chat = props.favorite ?? picked;
  if (chat) return <Chat {...props} favorite={chat} />;
  return (
    <Page title={t.chat.title} onBack={props.onBack}>
      <div className="px-4 py-4">
        <section className="card py-4">
          <h2 className="mb-3 text-base font-bold">{t.freeChat.choose}</h2>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(EXTERNAL_CHAT_PROVIDERS) as ExternalChatProviderId[]).map((id) => (
              <button key={id} type="button" className="btn-outline" onClick={() => setPicked(id)}>
                {EXTERNAL_CHAT_PROVIDERS[id].name}
              </button>
            ))}
          </div>
        </section>
      </div>
    </Page>
  );
}

function Chat({ favorite, question, fileNames, onReply, onChangeChat, onBack }: ChatScreenProps & { readonly favorite: ExternalChatProviderId }) {
  const [wasCopied, setWasCopied] = useState<boolean | null>(null);
  const [problem, setProblem] = useState<ErrorText | null>(null);
  const hasFiles = fileNames.length > 0;
  const { name, url, isPrefilled } = chatOpening(favorite, question, hasFiles);

  async function copy(): Promise<boolean> {
    const done = await copyText(question);
    setWasCopied(done);
    return done;
  }

  async function openChat(): Promise<void> {
    // An empty chat is no use while there is nothing to paste into it.
    if ((await copy()) || isPrefilled) window.open(url, "_blank", "noopener,noreferrer");
  }

  function applyReply(reply: string): void {
    try {
      const message = onReply(reply);
      setProblem(message ? { text: message, detail: "" } : null);
    } catch (error) {
      console.error(error);
      setProblem({ ...errorText(error), text: t.chat.wrongReply });
    }
  }

  return (
    <Page title={t.chat.title} onBack={onBack}>
      <div className="space-y-3 px-4 py-4">
        <section className="card py-4">
          <h2 className="mb-2 text-base font-bold">{t.chat.step1}</h2>
          {/* Said before the tap: after it, the chat covers this screen. */}
          <div className="mb-3 rounded-[9px] bg-note px-2.5 py-2 text-sm">
            {isPrefilled ? (
              <p>{t.chat.prefilled}</p>
            ) : (
              <>
                <p className="font-bold">{t.chat.empty}</p>
                <ol className="mt-1 list-inside list-decimal space-y-0.5">
                  <li>{t.chat.longPress}</li>
                  <li>{t.chat.paste}</li>
                  {hasFiles && (
                    <li>
                      {t.chat.attach}
                      <ul className="ps-4">
                        {fileNames.map((fileName, index) => (
                          <li key={`${fileName}-${index}`} dir="auto" className="truncate">
                            {fileName}
                          </li>
                        ))}
                      </ul>
                    </li>
                  )}
                  <li>{t.chat.sendIt}</li>
                </ol>
              </>
            )}
          </div>
          <button type="button" className="btn" onClick={() => void openChat()}>
            {isPrefilled ? t.chat.open(name) : t.chat.copyAndOpen(name)}
          </button>
          <div className="mt-1 flex justify-between gap-3 text-sm font-medium text-accent">
            <button type="button" className="py-2" onClick={() => void copy()}>
              {t.chat.copyAgain}
            </button>
            <button type="button" className="py-2" onClick={onChangeChat}>
              {t.chat.changeChat}
            </button>
          </div>
          {wasCopied !== null && (
            <p role="status" className="text-sm text-muted">
              {wasCopied ? t.chat.copied : t.chat.copyBlocked}
            </p>
          )}
          {wasCopied === false && (
            <>
              <textarea
                readOnly
                aria-label={t.chat.question}
                value={question}
                onFocus={(event) => event.target.select()}
                className="field mt-2 h-28 text-sm"
              />
              <a href={url} target="_blank" rel="noreferrer" className="block py-2 text-sm font-medium text-accent">
                {t.chat.open(name)}
              </a>
            </>
          )}
        </section>
        <section className="card py-4">
          <PasteExternalReply
            label={t.chat.step2}
            placeholder={t.chat.replyPlaceholder}
            applyLabel={t.sort}
            onApply={applyReply}
          />
          {problem && <Alert {...problem} />}
        </section>
      </div>
    </Page>
  );
}
