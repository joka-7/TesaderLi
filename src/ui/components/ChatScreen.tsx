import type { ExternalChatProviderId } from "modeldispatcher-browser-agent";
import { PasteExternalReply } from "modeldispatcher-react-ui";
import { useState } from "react";
import { chatOpening, copyText } from "../../adapters/externalChat";
import { errorText, type ErrorText } from "../errorText";
import { Alert } from "./Alert";
import { Page } from "./Page";

export interface ChatScreenProps {
  readonly favorite: ExternalChatProviderId;
  readonly question: string;
  readonly fileNames: readonly string[];
  /** Throws an `ExtractionError` when the pasted reply can't be used; returns a line to show, if any. */
  readonly onReply: (reply: string) => string | undefined;
  readonly onChangeChat: () => void;
  readonly onBack: () => void;
}

export function ChatScreen({ favorite, question, fileNames, onReply, onChangeChat, onBack }: ChatScreenProps) {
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
      setProblem({ ...errorText(error), text: "זו לא התשובה שביקשנו. מעתיקים מהצ'אט את כל התשובה ומדביקים שוב." });
    }
  }

  return (
    <Page title="צ'אט חינמי" onBack={onBack}>
      <div className="space-y-3 px-4 py-4">
        <section className="card py-4">
          <h2 className="mb-2 text-base font-bold">1. שולחים את השאלה בצ'אט</h2>
          {/* Said before the tap: after it, the chat covers this screen. */}
          <div className="mb-3 rounded-[9px] bg-note px-2.5 py-2 text-sm">
            {isPrefilled ? (
              <p>השאלה עוברת לצ'אט וגם מועתקת. אם הוא נפתח ריק, מדביקים אותה שם.</p>
            ) : (
              <>
                <p className="font-bold">הכפתור מעתיק את השאלה, והצ'אט נפתח ריק. שם:</p>
                <ol className="mt-1 list-inside list-decimal space-y-0.5">
                  <li>לוחצים לחיצה ארוכה על שורת הכתיבה.</li>
                  <li>בוחרים "הדבקה".</li>
                  {hasFiles && (
                    <li>
                      מצרפים את הקבצים, הם לא עוברים לבד:
                      <ul className="ps-4">
                        {fileNames.map((fileName, index) => (
                          <li key={`${fileName}-${index}`} dir="auto" className="truncate">
                            {fileName}
                          </li>
                        ))}
                      </ul>
                    </li>
                  )}
                  <li>שולחים.</li>
                </ol>
              </>
            )}
          </div>
          <button type="button" className="btn" onClick={() => void openChat()}>
            <span>
              {isPrefilled ? "פתיחת" : "העתקת השאלה ופתיחת"} <bdi>{name}</bdi>
            </span>
          </button>
          <div className="mt-1 flex justify-between gap-3 text-sm font-medium text-accent">
            <button type="button" className="py-2" onClick={() => void copy()}>
              העתקת השאלה שוב
            </button>
            <button type="button" className="py-2" onClick={onChangeChat}>
              החלפת צ'אט
            </button>
          </div>
          {wasCopied !== null && (
            <p role="status" className="text-sm text-muted">
              {wasCopied ? "✓ השאלה הועתקה, אפשר להדביק אותה בצ'אט." : "ההעתקה נחסמה בדפדפן. אפשר להעתיק את השאלה מכאן:"}
            </p>
          )}
          {wasCopied === false && (
            <>
              <textarea
                readOnly
                aria-label="השאלה לצ'אט"
                value={question}
                onFocus={(event) => event.target.select()}
                className="field mt-2 h-28 text-sm"
              />
              <a href={url} target="_blank" rel="noreferrer" className="block py-2 text-sm font-medium text-accent">
                פתיחת <bdi>{name}</bdi>
              </a>
            </>
          )}
        </section>
        <section className="card py-4">
          <PasteExternalReply
            label="2. מדביקים כאן את התשובה"
            placeholder="כל התשובה, כמו שהיא"
            applyLabel="תסדר לי"
            onApply={applyReply}
          />
          {problem && <Alert {...problem} />}
        </section>
      </div>
    </Page>
  );
}
