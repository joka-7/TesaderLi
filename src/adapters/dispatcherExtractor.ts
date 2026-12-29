/** The extractor over ModelDispatcher: the user's own keys, tried in order, straight from the browser. */

import {
  AllProvidersExhaustedError,
  applyModelReplacement,
  complete,
  loadConfig,
  NoProviderConfiguredError,
  PROVIDERS,
  saveConfig,
  isKnownProvider,
} from "modeldispatcher-browser-agent";
import type { Child, FoundBundle } from "../domain/models";
import { InvalidReplyError, parseBundle } from "../domain/parseBundle";
import { ExtractionError, type ExtractorPort } from "../ports/extractorPort";
import { instructions } from "./extractionPrompt";
import { filesToImages, type ImagesResult } from "./filesToImages";

/** The packages' default of 1,024 cuts a long school letter short. Kept under
 * the per-minute allowance of small free plans, which count this limit too. */
const MAX_TOKENS = 6000;

/** What a reply holds, whether it came from an API or was pasted from a chat. */
export function readReply(reply: string, children: readonly Child[] = []): FoundBundle {
  try {
    return parseBundle(reply, children);
  } catch (error) {
    if (error instanceof InvalidReplyError) throw new ExtractionError("unusable-reply", "", { cause: error });
    throw error;
  }
}

const providerName = (id: string): string => (isKnownProvider(id) ? PROVIDERS[id].name : id);

function translate(error: unknown): unknown {
  if (error instanceof NoProviderConfiguredError) return new ExtractionError("no-key", "", { cause: error });
  if (error instanceof AllProvidersExhaustedError) {
    const detail = error.attempts.map((a) => `${providerName(a.provider)}: ${a.error}`).join("\n");
    return new ExtractionError("provider-failed", detail, { cause: error });
  }
  return error;
}

/** What the adapter needs from outside; replaced in tests. */
export interface DispatcherDeps {
  readonly complete: typeof complete;
  readonly toImages: (files: readonly File[]) => Promise<ImagesResult>;
}

export function dispatcherExtractor(
  deps: DispatcherDeps = { complete, toImages: filesToImages },
): ExtractorPort {
  return {
    async extract({ text, files }, { children, ...context }, signal) {
      const { images, unreadPages } = await deps.toImages(files);
      signal.throwIfAborted();
      let reply: string;
      try {
        reply = await deps.complete(
          loadConfig(),
          [{ role: "user", content: text || "The message is in the attached images.", images }],
          {
            systemInstruction: instructions({ ...context, children: children.map(({ name }) => name) }),
            jsonMode: true,
            maxTokens: MAX_TOKENS,
            signal,
            onModelReplaced: (replacement) => saveConfig(applyModelReplacement(loadConfig(), replacement)),
          },
        );
      } catch (error) {
        signal.throwIfAborted();
        throw translate(error);
      }
      return { bundle: readReply(reply, children), unreadPages };
    },
  };
}
