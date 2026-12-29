import { EXTERNAL_CHAT_PROVIDERS, type ExternalChatProviderId } from "modeldispatcher-browser-agent";

/** Longer addresses are cut or refused on the way. */
const MAX_URL_LENGTH = 7000;

export interface ChatOpening {
  readonly name: string;
  readonly url: string;
  /** Whether the address carries the question. Otherwise the chat opens empty, and it has to be pasted. */
  readonly isPrefilled: boolean;
}

/** How to open a free chat for a question. Gemini and Groq have no address that takes one. */
export function chatOpening(chat: ExternalChatProviderId, question: string, hasFiles: boolean): ChatOpening {
  const { name, homeUrl, buildUrl } = EXTERNAL_CHAT_PROVIDERS[chat];
  // A question in the address is sent at once, before anyone can attach a file to it.
  const url = hasFiles ? undefined : buildUrl?.(question);
  return url && url.length <= MAX_URL_LENGTH
    ? { name, url, isPrefilled: true }
    : { name, url: homeUrl, isPrefilled: false };
}

/** Whether the text is now on the clipboard; browsers may refuse. */
export async function copyText(text: string, target: Partial<Pick<Navigator, "clipboard">> = navigator): Promise<boolean> {
  try {
    await target.clipboard?.writeText(text);
    return target.clipboard !== undefined;
  } catch {
    return false;
  }
}
