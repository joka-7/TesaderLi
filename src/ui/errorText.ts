import { t } from "../i18n";
import { CalendarAccountError } from "../ports/calendarAccountPort";
import { CloudError } from "../ports/cloudPort";
import { ExtractionError } from "../ports/extractorPort";

export interface ErrorText {
  readonly text: string;
  readonly detail: string;
}

export function errorText(error: unknown): ErrorText {
  if (error instanceof ExtractionError) return { text: t.errors.extraction[error.code], detail: error.detail };
  if (error instanceof CalendarAccountError) return { text: t.errors.calendar[error.code], detail: error.detail };
  if (error instanceof CloudError) return { text: t.errors.cloud[error.code], detail: error.detail };
  return { text: t.errors.unknown, detail: "" };
}
