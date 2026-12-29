import type { Language } from "../i18n";
import type { Child, FoundBundle } from "../domain/models";

/** What the user handed over: text, files, or both. */
export interface ExtractionInput {
  readonly text: string;
  readonly files: readonly File[];
}

/** A reason extraction failed that the user can do something about. */
export type ExtractionErrorCode =
  | "no-key"
  | "provider-failed"
  | "unusable-reply"
  | "unreadable-image"
  | "unreadable-pdf";

export class ExtractionError extends Error {
  readonly code: ExtractionErrorCode;
  /** The provider's own words, when it gave any. */
  readonly detail: string;

  constructor(code: ExtractionErrorCode, detail = "", options?: ErrorOptions) {
    super(detail ? `${code}: ${detail}` : code, options);
    this.name = "ExtractionError";
    this.code = code;
    this.detail = detail;
  }
}

export interface Extraction {
  readonly bundle: FoundBundle;
  /** Pages of a long PDF that were not read. */
  readonly unreadPages: number;
}

export interface ExtractionContext {
  readonly now: Date;
  /** Whom an item may be about. */
  readonly children: readonly Child[];
  /** What to write the items in; left out for the language of the message. */
  readonly itemLanguage?: Language;
}

/** Finds events, tasks, contacts and shopping in unstructured input. */
export interface ExtractorPort {
  /** Rejects with an {@link ExtractionError}, or an `AbortError` when `signal` aborts. */
  extract(input: ExtractionInput, context: ExtractionContext, signal: AbortSignal): Promise<Extraction>;
}
