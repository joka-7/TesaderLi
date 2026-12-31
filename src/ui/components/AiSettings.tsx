import {
  EXTERNAL_CHAT_PROVIDERS,
  type AgentConfig,
  type ExternalChatProviderId,
} from "modeldispatcher-browser-agent";
import { ModelPicker } from "modeldispatcher-react-ui";
import { useState } from "react";
import type { Language } from "../../i18n";
import { t } from "../../i18n";

const GLOSSARY = "https://joka-7.github.io/ModelDispatcher/ai-glossary.html";

const CHATS: readonly (ExternalChatProviderId | null)[] = [
  ...(Object.keys(EXTERNAL_CHAT_PROVIDERS) as ExternalChatProviderId[]),
  null,
];

export interface AiSettingsProps {
  readonly config: AgentConfig;
  readonly favorite: ExternalChatProviderId | null;
  readonly onConfigChange: (config: AgentConfig) => void;
  readonly onFavoriteChange: (favorite: ExternalChatProviderId | null) => void;
  readonly locale: Language;
}

/** First without a key, last with one. */
function FreeChat({
  favorite,
  onFavoriteChange,
  hasKey = false,
}: Pick<AiSettingsProps, "favorite" | "onFavoriteChange"> & { readonly hasKey?: boolean }) {
  return (
    <section aria-labelledby="free-chat" className="free-chat">
      <h4 id="free-chat" className="text-lg leading-snug font-bold text-free">
        {hasKey ? t.freeChat.titleKeyed : t.freeChat.title}
      </h4>
      <p className="mt-1">{hasKey ? t.freeChat.howKeyed : t.freeChat.how}</p>
      <p className="mt-2 mb-1.5 font-bold">{t.freeChat.choose}</p>
      <div role="group" aria-label={t.freeChat.choose} className="grid grid-cols-2 gap-2">
        {CHATS.map((id) => (
          <button key={id} type="button" aria-pressed={favorite === id} onClick={() => onFavoriteChange(id)}>
            {id ? EXTERNAL_CHAT_PROVIDERS[id].name : t.freeChat.eachTime}
          </button>
        ))}
      </div>
      {!hasKey && (
        <p role="status" className="mt-2.5 font-medium">
          {t.freeChat.next(favorite && EXTERNAL_CHAT_PROVIDERS[favorite].name)}
        </p>
      )}
    </section>
  );
}

function KeyExplained() {
  return (
    <details className="key-explained rounded-xl border border-line">
      <summary className="flex min-h-12 cursor-pointer items-center px-3 font-bold">{t.freeChat.explain}</summary>
      <dl className="px-3 pb-1">
        {t.freeChat.answers.map(([question, answer]) => (
          <div key={question}>
            <dt className="font-bold">{question}</dt>
            <dd className="mb-2.5">{answer}</dd>
          </div>
        ))}
      </dl>
      <a href={GLOSSARY} target="_blank" rel="noreferrer" className="block px-3 pb-3 text-sm text-accent">
        {t.freeChat.more}
      </a>
    </details>
  );
}

/**
 * Without a key: the free chats, then how to add one. With keys: the saved ones,
 * then adding another, folded. The key form itself is the one every app shares.
 */
export function AiSettings({ config, favorite, onConfigChange, onFavoriteChange, locale }: AiSettingsProps) {
  const hasKey = config.providers.length > 0;
  // Open for the first key, so that what the form says once it is added is seen.
  const [isAdding, setIsAdding] = useState(!hasKey);
  return (
    <div className={`ai-keys ${hasKey ? "has-key" : ""} ${isAdding ? "is-adding" : ""}`}>
      {!hasKey && (
        <>
          <FreeChat favorite={favorite} onFavoriteChange={onFavoriteChange} />
          <h4 className="mb-2 text-lg font-bold">{t.freeChat.withKey}</h4>
        </>
      )}
      {hasKey && (
        <button type="button" aria-expanded={isAdding} onClick={() => setIsAdding(!isAdding)} className="add-key">
          {t.freeChat.addAnother}
        </button>
      )}
      {(!hasKey || isAdding) && (
        <>
          <KeyExplained />
          <p className="key-note">{t.freeChat.keyNote}</p>
        </>
      )}
      <ModelPicker
        config={config}
        onConfigChange={onConfigChange}
        externalChatFavorite={favorite}
        onExternalChatFavoriteChange={onFavoriteChange}
        locale={locale}
      />
      {hasKey && <FreeChat hasKey favorite={favorite} onFavoriteChange={onFavoriteChange} />}
    </div>
  );
}
