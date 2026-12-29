import type { ExtractedBundle } from "../domain/models";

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
  readonly bundle: ExtractedBundle;
  /** Pages of a long PDF that were not read. */
  readonly unreadPages: number;
}

/** Finds events and tasks in unstructured input. */
export interface ExtractorPort {
  /** Rejects with an {@link ExtractionError}, or an `AbortError` when `signal` aborts. */
  extract(input: ExtractionInput, now: Date, signal: AbortSignal): Promise<Extraction>;
}
