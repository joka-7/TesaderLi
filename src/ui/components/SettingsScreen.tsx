import type { AgentConfig, ExternalChatProviderId } from "modeldispatcher-browser-agent";
import { ModelPicker } from "modeldispatcher-react-ui";
import { Page } from "./Page";

export interface SettingsScreenProps {
  readonly config: AgentConfig;
  readonly favorite: ExternalChatProviderId | null;
  readonly onConfigChange: (config: AgentConfig) => void;
  readonly onFavoriteChange: (favorite: ExternalChatProviderId | null) => void;
  readonly onDone: () => void;
}

export function SettingsScreen({ config, favorite, onConfigChange, onFavoriteChange, onDone }: SettingsScreenProps) {
  return (
    <Page
      title="הגדרות AI"
      onBack={onDone}
      footer={
        <button type="button" className="btn" onClick={onDone}>
          סיום
        </button>
      }
    >
      <div className="px-4 py-4">
        <p className="mb-4 rounded-[9px] bg-note px-2.5 py-2 text-sm">
          המפתח נשמר רק בטלפון הזה ונשלח רק לשירות שלו. כשיש מפתח משתמשים בו, ובלי מפתח בצ'אט המועדף.
        </p>
        <ModelPicker
          config={config}
          onConfigChange={onConfigChange}
          externalChatFavorite={favorite}
          onExternalChatFavoriteChange={onFavoriteChange}
          locale="he"
        />
      </div>
    </Page>
  );
}
