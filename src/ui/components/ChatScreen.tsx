import {
  EXTERNAL_CHAT_PROVIDERS,
  type ExternalChatProviderId,
  type OpenExternalChatResult,
} from "modeldispatcher-browser-agent";
import { AskExternallyButton, PasteExternalReply } from "modeldispatcher-react-ui";
import { useState } from "react";
import { errorText, type ErrorText } from "../errorText";
import { Alert } from "./Alert";
import { Page } from "./Page";

/** Longer addresses are cut or refused on the way; the question is on the clipboard anyway. */
const MAX_URL_LENGTH = 7000;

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
  const [opened, setOpened] = useState<OpenExternalChatResult | null>(null);
  const [problem, setProblem] = useState<ErrorText | null>(null);
  const chat = EXTERNAL_CHAT_PROVIDERS[favorite];
  const hasFiles = fileNames.length > 0;

  // A prefilled question is sent at once, before anyone can attach a file to it.
  const canPrefill = (url: string): boolean => !hasFiles && url.length <= MAX_URL_LENGTH;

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
          {hasFiles && (
            <div className="mb-3 rounded-[9px] bg-note px-2.5 py-2 text-sm">
              <p className="font-bold">הקבצים לא עוברים לבד.</p>
              <p>בצ'אט: מדביקים את השאלה, מצרפים את הקבצים האלה ורק אז שולחים.</p>
              <ul className="mt-1">
                {fileNames.map((name, index) => (
                  <li key={`${name}-${index}`} dir="auto" className="truncate">
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <AskExternallyButton
            favorite={favorite}
            question={question}
            locale="he"
            onExternalChat={setOpened}
            externalChatDeps={{
              open: (url) => window.open(canPrefill(url) ? url : chat.homeUrl, "_blank", "noopener,noreferrer"),
            }}
          />
          {opened && (
            <p role="status" className="mt-2 text-sm text-muted">
              {opened.copiedToClipboard
                ? "השאלה הועתקה. אם הצ'אט נפתח ריק, מדביקים אותה שם."
                : "ההעתקה נחסמה בדפדפן. אפשר להעתיק את השאלה מכאן:"}
            </p>
          )}
          {opened && !opened.copiedToClipboard && (
            <textarea
              readOnly
              aria-label="השאלה לצ'אט"
              value={question}
              onFocus={(event) => event.target.select()}
              className="field mt-2 h-28 text-sm"
            />
          )}
          <button type="button" className="mt-1 py-2 text-sm font-medium text-accent" onClick={onChangeChat}>
            החלפת צ'אט
          </button>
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
