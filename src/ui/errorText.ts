import { ExtractionError, type ExtractionErrorCode } from "../ports/extractorPort";

const TEXTS: Readonly<Record<ExtractionErrorCode, string>> = {
  "no-key": "עוד לא הוגדר מפתח AI.",
  "provider-failed": "שירות ה-AI לא החזיר תשובה.",
  "unusable-reply": "התשובה של ה-AI חזרה חתוכה או לא בפורמט הנכון. אפשר לנסות שוב.",
  "unreadable-image": "לא הצלחתי לפתוח את התמונה. אפשר לצלם את המסך ולצרף את הצילום.",
  "unreadable-pdf": "לא הצלחתי לפתוח את ה-PDF. אולי הוא נעול בסיסמה או פגום.",
};

export interface ErrorText {
  readonly text: string;
  readonly detail: string;
}

export function errorText(error: unknown): ErrorText {
  if (error instanceof ExtractionError) return { text: TEXTS[error.code], detail: error.detail };
  return { text: "משהו השתבש. אפשר לנסות שוב.", detail: "" };
}
