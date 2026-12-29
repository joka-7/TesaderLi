import { CalendarAccountError, type CalendarAccountErrorCode } from "../ports/calendarAccountPort";
import { CloudError, type CloudErrorCode } from "../ports/cloudPort";
import { ExtractionError, type ExtractionErrorCode } from "../ports/extractorPort";

const TEXTS: Readonly<Record<ExtractionErrorCode, string>> = {
  "no-key": "עוד לא הוגדר מפתח AI.",
  "provider-failed": "שירות ה-AI לא החזיר תשובה.",
  "unusable-reply": "התשובה של ה-AI חזרה חתוכה או לא בפורמט הנכון. אפשר לנסות שוב.",
  "unreadable-image": "לא הצלחתי לפתוח את התמונה. אפשר לצלם את המסך ולצרף את הצילום.",
  "unreadable-pdf": "לא הצלחתי לפתוח את ה-PDF. אולי הוא נעול בסיסמה או פגום.",
};

const CALENDAR_TEXTS: Readonly<Record<CalendarAccountErrorCode, string>> = {
  "popup-blocked": "הדפדפן חסם את החלון של Google. לחיצה נוספת אמורה לפתוח אותו.",
  "not-completed": "ההתחברות ל-Google לא הושלמה.",
  "permissions-missing": "Google לא נתנה את כל ההרשאות. צריך להתחבר שוב ולסמן את מה שהיא מציגה.",
  "calendar-gone": "היומן הזה כבר לא קיים ב-Google. אפשר להתנתק בהגדרות ולהתחבר שוב.",
  expired: "ההתחברות ל-Google פגה. לחיצה נוספת תחבר מחדש.",
  offline: "אין חיבור ל-Google. אפשר לנסות שוב כשיש אינטרנט.",
  refused: "Google לא קיבלה את הבקשה.",
};

const CLOUD_TEXTS: Readonly<Record<CloudErrorCode, string>> = {
  "popup-blocked": CALENDAR_TEXTS["popup-blocked"],
  "not-completed": "ההתחברות ל-Google לא הושלמה.",
  expired: "ההתחברות ל-Google פגה. לחיצה על סנכרון תחבר מחדש.",
  offline: CALENDAR_TEXTS.offline,
  "other-account":
    "המידע בטלפון הזה סונכרן עם חשבון Google אחר, ולכן לא חיברתי אותו לחשבון הזה. אפשר להתחבר לחשבון הקודם, או לשמור גיבוי, למחוק את כל הנתונים ואז להתחבר.",
  refused: "Google Drive לא קיבל את הבקשה. אם Google ביקשה הרשאה, צריך לסמן אותה בהתחברות.",
};

export interface ErrorText {
  readonly text: string;
  readonly detail: string;
}

export function errorText(error: unknown): ErrorText {
  if (error instanceof ExtractionError) return { text: TEXTS[error.code], detail: error.detail };
  if (error instanceof CalendarAccountError) return { text: CALENDAR_TEXTS[error.code], detail: error.detail };
  if (error instanceof CloudError) return { text: CLOUD_TEXTS[error.code], detail: error.detail };
  return { text: "משהו השתבש. אפשר לנסות שוב.", detail: "" };
}
