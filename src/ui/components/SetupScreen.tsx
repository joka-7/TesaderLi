import { EXTERNAL_CHAT_PROVIDERS, type ExternalChatProviderId } from "modeldispatcher-browser-agent";
import { useState } from "react";
import { Icon, type IconProps } from "./Icon";
import { Page } from "./Page";

function OptionHeading({ icon, title }: { readonly icon: IconProps["name"]; readonly title: string }) {
  return (
    <h2 className="flex items-center gap-2.5 text-[17px] font-bold">
      <span className="text-accent">
        <Icon name={icon} size={26} />
      </span>
      {title}
    </h2>
  );
}

export interface SetupScreenProps {
  readonly onUseKey: () => void;
  readonly onUseChat: (chat: ExternalChatProviderId) => void;
  readonly onBack: () => void;
}

export function SetupScreen({ onUseKey, onUseChat, onBack }: SetupScreenProps) {
  const [isChoosing, setIsChoosing] = useState(false);
  return (
    <Page title="איך להפעיל את ה-AI" onBack={onBack}>
      <div className="space-y-2.5 px-4 py-4">
        <p className="mb-3 text-base">בפעם הראשונה בוחרים דרך אחת. אפשר להחליף אחר כך בהגדרות.</p>
        <section className="card py-4">
          <OptionHeading icon="key" title="יש לי מפתח" />
          <p className="mt-1.5 mb-3 text-muted">
            <bdi>Gemini</bdi>, <bdi>OpenAI</bdi>, <bdi>Claude</bdi> או <bdi>Groq</bdi>. המפתח נשמר רק בטלפון שלך.
          </p>
          <button type="button" className="btn" onClick={onUseKey}>
            הוספת מפתח
          </button>
        </section>
        <section className="card py-4">
          <OptionHeading icon="chat" title="אין לי מפתח" />
          <p className="mt-1.5 mb-3 text-muted">
            עובדים דרך צ'אט חינמי: מעתיקים את השאלה, שולחים אותה בצ'אט ומדביקים כאן את התשובה.
          </p>
          {isChoosing ? (
            <div>
              <h3 className="mb-2 font-bold">באיזה צ'אט?</h3>
              <div className="space-y-2">
                {Object.values(EXTERNAL_CHAT_PROVIDERS).map(({ id, name }) => (
                  <button key={id} type="button" className="btn-outline" onClick={() => onUseChat(id)}>
                    {name}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <button type="button" className="btn-outline" onClick={() => setIsChoosing(true)}>
              המשך עם צ'אט חינמי
            </button>
          )}
        </section>
        <p className="px-1 text-sm text-muted">
          ההודעה והתמונה נשלחות רק לשירות שבחרת. לאפליקציה אין שרת משלה.
        </p>
      </div>
    </Page>
  );
}
