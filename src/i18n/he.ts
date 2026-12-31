/** Hebrew: the first language, whose shape the others follow. */

import type { Department, SpokenUnit, TaskCategory } from "../domain/models";
import { isolated } from "./isolated";

const WEEKDAYS = ["יום ראשון", "יום שני", "יום שלישי", "יום רביעי", "יום חמישי", "יום שישי", "שבת"] as const;

/** One, two and many, the way Hebrew counts them. */
const UNITS: Readonly<Record<SpokenUnit, readonly [one: string, two: string, many: string]>> = {
  minutes: ["דקה", "שתי דקות", "דקות"],
  hours: ["שעה", "שעתיים", "שעות"],
  days: ["יום", "יומיים", "ימים"],
  weeks: ["שבוע", "שבועיים", "שבועות"],
};

/** "לאימון", or "ל-Zoom" before a title that doesn't open with a Hebrew letter. */
const towards = (title: string): string => (/^[א-ת]/.test(title) ? `ל${title}` : `ל-${title}`);

/** Hebrew joins "and" to a word, but needs a hyphen before a digit. */
const andLast = (text: string): string => `ו${/^\d/.test(text) ? "-" : ""}${text}`;

export const he = {
  direction: "rtl" as "rtl" | "ltr",
  locale: "he-IL",
  privacyUrl: "/privacy.html",
  appName: "תסדר לי",
  /** The button that sorts a message. */
  sort: "תסדר לי",

  back: "חזרה",
  cancel: "ביטול",
  change: "שינוי",
  close: "סגירה",
  done: "סיום",
  save: "שמירה",
  add: "הוספה",
  open: "פתיחה",
  send: "שליחה",
  wait: "רגע…",
  settings: "הגדרות",
  allDay: "כל היום",
  /** In a narrow column. */
  allDayShort: "כל היום",
  hour: "שעה",
  edit: (title: string) => `עריכת ${title}`,
  remove: (name: string) => `הסרת ${name}`,

  dates: {
    today: "היום",
    yesterday: "אתמול",
    short: (day: number, month: number) => `${day}.${month}`,
    /** `weekday` 0 is Sunday. */
    long: (weekday: number, day: number, month: number) => `${WEEKDAYS[weekday] ?? ""} ${day}.${month}`,
    allDay: "כל היום",
    days: (from: string, to: string) => `${from} עד ${to}`,
    hours: (from: string, to: string) => `${from} עד ${to}`,
  },

  freeChat: {
    titleKeyed: "צ'אט חינמי, גם כשיש מפתח",
    howKeyed: 'במסך הבית לוחצים על "לשאול AI חיצוני", ומדביקים שם את התשובה.',
    title: "אין לך מפתח, או שזה מסובך? אפשר גם בלי",
    how: "מעתיקים את ההודעה לצ'אט חינמי, ומדביקים כאן את התשובה.",
    choose: "באיזה צ'אט להשתמש?",
    eachTime: "לבחור כל פעם",
    next: (name: string | null) => (name ? `נבחר ${name}. לוחצים "תסדר לי" והצ'אט ייפתח.` : "בוחרים צ'אט, ואז לוחצים \"תסדר לי\"."),
    withKey: "יש לך מפתח? הסידור יקרה כאן",
    explain: "מה זה מפתח, וכמה זה עולה?",
    answers: [
      ["מה זה מפתח?", "קוד אישי שמקבלים מהאתר של שירות AI, כמו Google. איתו האפליקציה שואלת את ה-AI בשמך."],
      ["כמה זה עולה?", "ל-Google Gemini ול-Groq יש מפתח חינמי, עם מגבלה על מספר השאלות."],
      ["ומה זה מודל?", "הגרסה של ה-AI שעונה לך. כבר נבחרה אחת, ולא חייבים לשנות."],
    ] as readonly (readonly [string, string])[],
    more: "עוד מילים מעולם ה-AI, באתר אחר ↗",
    keyNote: "המפתח נשמר רק בטלפון הזה ונשלח רק לשירות שלו.",
    addAnother: "הוספת מפתח",
  },
  reminders: {
    atStart: "בתחילת האירוע",
    beforeStart: "לפני ההתחלה",
    beforeDay: "לפני האירוע",
    howMany: "כמה",
    whichUnit: "יחידת זמן",
    unitNames: { minutes: "דקות", hours: "שעות", days: "ימים", weeks: "שבועות" },
    invalid: (max: number) => `צריך לרשום מספר מ-1 עד ${max}.`,
    before(amount: number, unit: SpokenUnit): string {
      const [one, two, many] = UNITS[unit];
      if (amount === 1) return `${one} לפני`;
      return amount === 2 ? `${two} לפני` : `${amount} ${many} לפני`;
    },
    sameDay: "ביום עצמו",
    at: (day: string, time: string) => `${day} ב-${time}`,
    all(labels: readonly string[]): string {
      const last = labels.at(-1) ?? "";
      return labels.length === 1 ? `תזכורת ${last}` : `תזכורת ${labels.slice(0, -1).join(", ")} ${andLast(last)}`;
    },
    none: "בלי תזכורת",
    passed: "זמן התזכורת עבר",
    whichDay: "באיזה יום",
    whichHour: "באיזו שעה",
    howLongBefore: "כמה זמן לפני",
    remove: "הסרת התזכורת",
    add: "+ הוספת תזכורת",
  },

  bundle: {
    events: (count: number) => (count === 1 ? "אירוע אחד" : `${count} אירועים`),
    shopping: "רשימת קניות",
    allDone: "הכול בוצע",
    tasksLeft: (count: number) => (count === 1 ? "נשארה משימה אחת" : `נשארו ${count} משימות`),
  },

  tasks: {
    /** Short, beside the task. */
    words: { payment: "לשלם", equipment: "להביא", action: "לעשות" } satisfies Record<TaskCategory, string>,
    /** Before the title of a task that goes into a calendar. */
    calendarTitle: { payment: "לשלם: ", equipment: "להביא: ", action: "" } satisfies Record<TaskCategory, string>,
    headings: { payment: "תשלומים", equipment: "להביא", action: "לעשות" } satisfies Record<TaskCategory, string>,
    bringTo: (event: string) => `להביא ${towards(event)}`,
    until: (day: string, time?: string) => `עד ${day}${time ? ` ב-${time}` : ""}`,
    forEvent: (event: string, day: string) => `${towards(event)} ב${day}`,
    bringList: (things: string) => `להביא: ${things}`,
    toCalendar: "הוספה ליומן",
    toKandone: "שליחה ל-KanDOne",
    title: "משימה",
    dueDate: "עד תאריך",
    remove: "מחיקת המשימה",
  },

  shopping: {
    departments: {
      produce: "פירות וירקות",
      bakery: "לחם ומאפים",
      dairy: "חלב וביצים",
      meat: "בשר ודגים",
      pantry: "מזווה",
      frozen: "קפואים",
      drinks: "שתייה",
      cleaning: "ניקיון ובית",
      pharmacy: "היגיינה ופארם",
      other: "שונות",
    } satisfies Record<Department, string>,
    /** `amount` as "12.90". */
    shekels: (amount: string) => `${amount} ₪`,
    about: (cost: string) => `בערך ${cost}`,
    addPrice: "הוספת מחיר",
    editItem: (name: string, cost: string) => `${name}: ${cost}, שינוי`,
    product: "מוצר",
    amount: (unit?: string) => `כמות${unit ? ` (${unit})` : ""}`,
    priceOf: (unit?: string) => `מחיר ל${unit ? `-${unit} אחד` : "יחידה"}, ₪`,
    priceKept: "מחיר שתיקנת יישמר גם לרשימות הבאות.",
    remove: "מחיקת המוצר",
    total: "סך הכול",
    estimates: 'מחירים עם "בערך" הם הערכה של ה-AI, ולא מחירים של חנות.',
    unpriced: (count: number) => (count === 1 ? "למוצר אחד אין מחיר." : `ל-${count} מוצרים אין מחיר.`),
  },

  home: {
    withKey: (names: string) => `✓ יש מפתח AI (${names})`,
    noKey: "אין מפתח AI",
    noKeyChat: (chat: string) => `אין מפתח AI, הסידור עובר דרך ${chat}`,
    toSettings: "הוספת מפתח",
    askOutside: "לשאול AI חיצוני ↗",
    question: "מה לסדר לך?",
    placeholder: "מדביקים הודעה, או כותבים משימות ורשימת קניות במילים שלך. אפשר להוסיף גם מה זה ושל מי",
    image: "תמונה",
    camera: "צילום",
    files: "קבצים שצורפו",
    reading: "רגע, קורא…",
    unsynced: "יש שינויים שעוד לא ב-Google Drive",
    sync: "סנכרון",
    previous: "סידורים קודמים",
    shareHint: "באנדרואיד, אחרי הוספה למסך הבית, אפשר גם לשתף לכאן ישר מוואטסאפ.",
    privacy: "פרטיות",
    upcoming: "בקרוב",
    whose: "של מי להציג",
    everyone: "כולם",
    overdue: "באיחור",
    undated: "בלי תאריך",
    search: "חיפוש בסידורים",
    noMatches: "לא נמצא כלום.",
    showAll: "להציג הכול",
    shoppingList: (count: number) => `רשימת קניות (${count})`,
    addByHand: "+ הוספה ידנית",
    nothingAhead: "אין כאן כלום בקרוב.",
    whole: "כל מה שבהמשך",
  },

  app: {
    nothingFound: "לא מצאתי כאן אירועים, משימות, קניות או אנשי קשר.",
    noDateFound:
      "מצאתי אירוע, אבל בלי תאריך, ולא מצאתי אירוע שמור שהוא מתאים לו. אפשר להוסיף תאריך ולנסות שוב.",
    saveFailed: "לא הצלחתי לשמור בטלפון. מה שהשתנה עכשיו יימחק אחרי סגירת האפליקציה.",
    newVersion: "יש גרסה חדשה של האפליקציה",
    update: "עדכון",
  },

  result: {
    title: "מה מצאתי",
    events: (count: number) => `יומן (${count})`,
    tasks: (count: number) => `משימות (${count})`,
    shopping: (count: number) => `קניות (${count})`,
    contacts: (count: number) => `אנשי קשר (${count})`,
    deleteMessage: "מחיקת ההודעה",
    deleteQuestion: "למחוק את ההודעה וכל מה שנמצא בה?",
    deleteNote: "מה שכבר נוסף ליומן נשאר ביומן.",
    noEvents: "אין כאן אירועים",
    noTasks: "אין כאן משימות",
    skipped: (count: number) =>
      count === 1
        ? "פריט אחד חזר בלי תאריך או כותרת, ולא נכלל כאן."
        : `${count} פריטים חזרו בלי תאריך או כותרת, ולא נכללו כאן.`,
    unreadPages: (count: number) => `ה-PDF ארוך: ${count} העמודים האחרונים לא נקראו.`,
    whose: "של מי ההודעה?",
    share: "שתף לוואטסאפ",
    shared: "נשלח רק מה שעוד לא סומן",
    copied: "הרשימה הועתקה, אפשר להדביק בוואטסאפ",
    listCopied: "הרשימה הועתקה",
    shareFailed: "לא הצלחתי לשתף מהדפדפן הזה",
    allBought: "הכול נקנה",
    allToKandone: "הכול ל-KanDOne",
    firstToKandone: (count: number) => `${count} הראשונות ל-KanDOne`,
    allInOneFile: "הכול יחד בקובץ יומן, עם התזכורות",
    fileOpens: "נפתח ביומן של הטלפון",
    fileDownloads: "הקובץ יורד, ופותחים אותו כדי להוסיף ליומן",
    trip: "נראה שזה טיול. אפשר לבנות ממנו תוכנית לפי ימים.",
    planTrip: "תכנון ב-AppMyTrip",
    adding: "רגע, מוסיף…",
    allAdded: "הכול ביומן",
    addAll: "הוסף הכול ליומן",
    orFile: `או כקובץ (${isolated(".ics")})`,
  },

  event: {
    addToMine: "הוספה ליומן שלי",
    openGoogle: "פתיחה ביומן Google",
    googleReminder: "בקישור ל-Google התזכורות שבחרת לא עוברות.",
    remindersInFile: (reminders: string) => `בקובץ יש ${reminders}.`,
    noHour: "לא נמצאה שעה בהודעה",
    waze: "ניווט ב-Waze",
    whatsapp: "שליחה בוואטסאפ",
    studyPlan: "תוכנית לימוד ב-StepByLearn",
    meeting: "קביעה באז קבענו",
    title: "כותרת",
    date: "תאריך",
    start: "התחלה",
    end: "סיום",
    place: "מקום",
    notes: "הערות",
    remove: "מחיקת האירוע",
    whose: "של מי",
    unmarked: "לא מסומן",
  },

  changes: {
    label: "שינוי באירוע שמור",
    what: {
      date: { changed: "והתאריך השתנה", update: "עדכון התאריך" },
      time: { changed: "והשעה השתנתה", update: "עדכון השעה" },
      place: { changed: "והמקום השתנה", update: "עדכון המקום" },
    },
    several: { changed: "והפרטים השתנו", update: "עדכון הפרטים" },
    known: (title: string, changed: string) => `"${title}" כבר נמצא אצלך, ${changed}`,
    was: (before: string, after: string) => `היה ${before}, ועכשיו ${after}.`,
    now: (after: string) => `עכשיו ${after}.`,
    keepBoth: "להשאיר את שניהם",
    updated: (title: string) => `"${title}" עודכן כאן.`,
    fixCalendar: "אם הוא כבר ביומן שלך, צריך לתקן אותו שם.",
    openSaved: "לאירוע המעודכן",
  },

  contacts: {
    call: "חיוג",
    whatsapp: "וואטסאפ",
    save: "שמירה בטלפון",
    note: 'שום דבר לא נשמר באנשי הקשר שלך בלי לחיצה. "שמירה בטלפון" מכינה כרטיס, ופותחים אותו כדי לשמור.',
  },

  setup: {
    title: "איך להפעיל את ה-AI",
    intro: "בפעם הראשונה בוחרים דרך אחת. אפשר להחליף אחר כך בהגדרות.",
    hasKey: "יש לי מפתח",
    keyText: `${["Gemini", "OpenAI", "Claude"].map(isolated).join(", ")} או ${isolated("Groq")}. המפתח נשמר רק בטלפון שלך.`,
    addKey: "הוספת מפתח",
    noKey: "אין לי מפתח",
    chatText: "עובדים דרך צ'אט חינמי: מעתיקים את השאלה, שולחים אותה בצ'אט ומדביקים כאן את התשובה.",
    whichChat: "באיזה צ'אט?",
    useChat: "המשך עם צ'אט חינמי",
    privacy: "ההודעה והתמונה נשלחות רק לשירות שבחרת. לאפליקציה אין שרת משלה.",
  },

  chat: {
    title: "צ'אט חינמי",
    step1: "1. שולחים את השאלה בצ'אט",
    prefilled: "השאלה עוברת לצ'אט וגם מועתקת. אם הוא נפתח ריק, מדביקים אותה שם.",
    empty: "הכפתור מעתיק את השאלה, והצ'אט נפתח ריק. שם:",
    longPress: "לוחצים לחיצה ארוכה על שורת הכתיבה.",
    paste: 'בוחרים "הדבקה".',
    attach: "מצרפים את הקבצים, הם לא עוברים לבד:",
    sendIt: "שולחים.",
    open: (name: string) => `פתיחת ${isolated(name)}`,
    copyAndOpen: (name: string) => `העתקת השאלה ופתיחת ${isolated(name)}`,
    copyAgain: "העתקת השאלה שוב",
    changeChat: "החלפת צ'אט",
    copied: "✓ השאלה הועתקה, אפשר להדביק אותה בצ'אט.",
    copyBlocked: "ההעתקה נחסמה בדפדפן. אפשר להעתיק את השאלה מכאן:",
    question: "השאלה לצ'אט",
    step2: "2. מדביקים כאן את התשובה",
    replyPlaceholder: "כל התשובה, כמו שהיא",
    wrongReply: "זו לא התשובה שביקשנו. מעתיקים מהצ'אט את כל התשובה ומדביקים שוב.",
  },

  preferences: {
    groups: { help: "עזרה והתקנה", display: "תצוגה", family: "ילדים ותזכורות", ai: "AI ואפליקציות", backup: "סנכרון וגיבוי", myApps: "האפליקציות שלי", about: "על האפליקציה" },
    guideHint: "מה יש באפליקציה, ואיך משתמשים בה",
    explainShow: "הצגת הסברים על כל ההגדרות",
    textSize: "גודל גופן",
    textSizes: { small: "קטן", normal: "רגיל", large: "גדול" },
    textSizeHint: "משנה את גודל הטקסט בכל המסכים.",
    code: "קוד",
    allApps: "כל האפליקציות",
    allAppsUse: "מה כל אפליקציה עושה, עם קישור לכולן",
    credit: "נבנה על ידי joka-7",
    language: "שפה",
    translateItems: "לתרגם גם אירועים ומשימות",
    translateItemsHint: "מההודעה הבאה, ה-AI יכתוב אותם בעברית גם כשההודעה בשפה אחרת. המקום ושמות אנשי הקשר נשארים כמו בהודעה.",
    reminders: "תזכורות",
    remindersNote: "שינוי כאן חל על הודעות חדשות. באירוע שכבר נמצא משנים על הכרטיס שלו.",
    exam: "אירוע של יום שלם",
    examHint: "למשל מבחן, טיול או חופשה. חל גם על מבחן עם שעה.",
    timed: "אירוע עם שעה",
    ai: "AI ומפתחות",
    aiKeys: (names: string) => `${names}, המפתח שמור רק בטלפון`,
    aiChat: (name: string) => `בלי מפתח, דרך ${name}`,
    aiMissing: "עוד לא הוגדר",
    theme: "מראה",
    themes: { system: "לפי הטלפון", light: "בהיר", dark: "כהה" },
    apps: "שליחה לאפליקציות אחרות",
    appsNote:
      "כפתור מופיע רק איפה שהוא מתאים. רק לחיצה עליו מעבירה את הפרטים, ובאפליקציה השנייה מאשרים לפני שמשהו נשמר.",
    appNames: { kandone: "KanDOne", azkavanu: "אז קבענו", stepbylearn: "StepByLearn", appmytrip: "AppMyTrip" },
    appUses: {
      kandone: "משימות",
      azkavanu: "שיעור או חברותא",
      stepbylearn: "תוכנית לימוד למבחן",
      appmytrip: "תכנון טיול משפחתי",
    },
    family: "ילדים",
    childName: "שם הילד או הילדה",
    name: "שם",
    familyNote: "השמות עוזרים לסדר כל אירוע לילד הנכון. הם נשלחים ל-AI יחד עם ההודעה.",
    guide: "הדרכה קצרה",
    install: "התקנה במסך הבית",
    installAction: "התקנה",
    installed: "האפליקציה מותקנת.",
    installApple: 'ב-Safari: כפתור השיתוף, ואז "הוסף למסך הבית".',
    installByHand: 'בתפריט של הדפדפן: "התקנת האפליקציה" או "הוספה למסך הבית".',
    feedback: "משוב במייל",
    privacy: "פרטיות",
    website: "האתר",
  },

  backup: {
    title: "גיבוי ושחזור",
    note: "קובץ עם כל מה ששמור כאן: אירועים, משימות, קניות, אנשי קשר והגדרות. מפתח ה-AI לא נכנס לקובץ.",
    save: "שמירת גיבוי",
    restore: "שחזור מקובץ",
    password: "סיסמה לקובץ (לא חובה)",
    passwordNote: "עם סיסמה הקובץ נשמר מוצפן. אם שוכחים אותה אי אפשר לשחזר.",
    locked: "הקובץ נעול. כותבים את הסיסמה הנכונה ובוחרים את הקובץ שוב.",
    restored: "✓ הגיבוי שוחזר, יחד עם מה שכבר היה כאן.",
    unreadable: "זה לא קובץ גיבוי של תסדר לי, או שהוא נפגם.",
  },

  byHand: {
    addItem: "הוספת מוצר",
    title: "הוספה ידנית",
    what: "מה להוסיף",
    event: "אירוע",
    task: "משימה",
    item: "קנייה",
    shoppingTitle: "רשימת קניות",
  },
  undo: {
    removed: "נמחק",
    undo: "להחזיר",
  },

  crash: {
    title: "משהו השתבש",
    note: "מה ששמור בטלפון לא נמחק. אפשר לפתוח מחדש, או לשמור גיבוי קודם.",
    reopen: "לפתוח מחדש",
  },

  deletion: {
    button: "מחיקת כל הנתונים",
    question: "למחוק את כל הנתונים מהטלפון הזה?",
    note: "האירועים, המשימות, הקניות, אנשי הקשר, ההגדרות ומפתח ה-AI יימחקו. אי אפשר לבטל את זה, אז כדאי לשמור גיבוי קודם.",
    driveNote: "מה שנשמר ב-Google Drive נשאר שם, ויחזור אם תתחבר שוב.",
    confirm: "מחיקה",
  },

  drive: {
    title: "סנכרון עם Google Drive",
    note: "מה ששמור כאן יופיע גם בטלפון ובמחשב האחרים שלך, ולא ילך לאיבוד. זה נשמר בתיקייה נסתרת ב-Drive שלך, והאפליקציה לא רואה את שאר הקבצים. מפתח ה-AI לא מסונכרן.",
    expired: "ההתחברות פגה. מה שמשתנה נשמר בטלפון, ויסונכרן אחרי לחיצה.",
    behind: "יש שינויים שעוד לא סונכרנו.",
    syncedAt: (time: string) => `סונכרן ב-${time}.`,
    connected: "מחובר.",
    connect: "חיבור ל-Google Drive",
    syncNow: "סנכרון עכשיו",
    signInAndSync: "התחברות וסנכרון",
    erase: "מחיקה מ-Drive",
    eraseQuestion:
      "למחוק מ-Drive את מה שהאפליקציה שמרה שם, ולהתנתק? מה שבטלפון הזה נשאר, ומכשיר אחר שעדיין מחובר ישמור שם שוב.",
  },

  account: {
    connected: "מחובר",
    disconnect: "ניתוק",
  },

  calendar: {
    title: "חיבור ליומן Google",
    experimental: "ניסיוני",
    main: "היומן הראשי",
    own: 'אירועים נכנסים בלחיצה אחת ליומן "תסדר לי" שלך, עם התזכורות שבחרת.',
    single: "אירועים ייכנסו ליומן אחד, עם התזכורות.",
    several: (count: number) => `אפשר לבחור על כל אירוע לאיזה מ-${count} היומנים להוסיף אותו, עם התזכורות.`,
    alsoExisting: "לבחור גם יומנים קיימים",
    refresh: "רענון רשימת היומנים",
    note: 'אחרי התחברות "הוסף ליומן" שומר את האירוע בלחיצה אחת, עם התזכורות שבחרת כאן. בלי להתחבר הכול ממשיך לעבוד כרגיל.',
    connectOwn: "ליומן חדש בשם תסדר לי",
    ownNote: "האפליקציה יוצרת יומן משלה, ולא רואה את היומנים האחרים.",
    connectExisting: "ליומנים שכבר יש לי",
    existingNote:
      "האפליקציה תבקש לראות את רשימת היומנים ולערוך אירועים. היא רק מוסיפה אירועים שבחרת, ולא קוראת אירועים קיימים.",
    leftAtGoogle: "נותק כאן. כדי לבטל את ההרשאה גם אצל Google:",
    connections: "האפליקציות המחוברות לחשבון",
    calendar: "יומן",
    add: "הוסף ליומן",
    update: "עדכן ביומן",
    addAgain: "הוסף שוב",
    heldBy: (names: string) => `✓ נמצא ביומן ${isolated(names)}`,
    noLateReminder: "תזכורת ביום האירוע עצמו לא עוברת ליומן המחובר.",
  },

  errors: {
    unknown: "משהו השתבש. אפשר לנסות שוב.",
    extraction: {
      "no-key": "עוד לא הוגדר מפתח AI.",
      "provider-failed": "שירות ה-AI לא החזיר תשובה.",
      "unusable-reply": "התשובה של ה-AI חזרה חתוכה או לא בפורמט הנכון. אפשר לנסות שוב.",
      "unreadable-image": "לא הצלחתי לפתוח את התמונה. אפשר לצלם את המסך ולצרף את הצילום.",
      "unreadable-pdf": "לא הצלחתי לפתוח את ה-PDF. אולי הוא נעול בסיסמה או פגום.",
    },
    calendar: {
      "popup-blocked": "הדפדפן חסם את החלון של Google. לחיצה נוספת אמורה לפתוח אותו.",
      "not-completed": "ההתחברות ל-Google לא הושלמה.",
      "permissions-missing": "Google לא נתנה את כל ההרשאות. צריך להתחבר שוב ולסמן את מה שהיא מציגה.",
      "calendar-gone": "היומן הזה כבר לא קיים ב-Google. אפשר להתנתק בהגדרות ולהתחבר שוב.",
      expired: "ההתחברות ל-Google פגה. לחיצה נוספת תחבר מחדש.",
      offline: "אין חיבור ל-Google. אפשר לנסות שוב כשיש אינטרנט.",
      refused: "Google לא קיבלה את הבקשה.",
    },
    cloud: {
      "popup-blocked": "הדפדפן חסם את החלון של Google. לחיצה נוספת אמורה לפתוח אותו.",
      "not-completed": "ההתחברות ל-Google לא הושלמה.",
      expired: "ההתחברות ל-Google פגה. לחיצה על סנכרון תחבר מחדש.",
      offline: "אין חיבור ל-Google. אפשר לנסות שוב כשיש אינטרנט.",
      "other-account":
        "המידע בטלפון הזה סונכרן עם חשבון Google אחר, ולכן לא חיברתי אותו לחשבון הזה. אפשר להתחבר לחשבון הקודם, או לשמור גיבוי, למחוק את כל הנתונים ואז להתחבר.",
      refused: "Google Drive לא קיבל את הבקשה. אם Google ביקשה הרשאה, צריך לסמן אותה בהתחברות.",
    },
  },

  /** What is written into other apps. */
  handOff: {
    examOn: (day: string, year: string) => `לקראת מבחן ב${day}.${year}.`,
    material: (material: string) => `החומר: ${material}`,
  },

  guide: {
    label: "הדרכה",
    offer: "רוצים לנסות? שלושה צעדים על הודעה לדוגמה, חצי דקה.",
    start: "נתחיל",
    notNow: "לא עכשיו",
    menu: "מה עוד אפשר לנסות?",
    more: "מה עוד?",
    tried: "✓ ניסיתם",
    counter: (step: number, steps: number) => `${step} מתוך ${steps}`,
    exit: "יציאה",
    understood: "הבנתי",
    finished: "סיימתי",
    activate: "להפעלת ה-AI",
    sample: {
      bundle: "עדכון מהכיתה",
      exam: "מבחן בחשבון",
      material: "שברים",
      equipment: ["מחברת", "סרגל"],
      message: (day: string) => `שלום הורים, ב${day} יתקיים מבחן בחשבון על שברים. נא להביא מחברת וסרגל.`,
      children: ["נועה", "יותם"],
      shopping: "קניות לשבת",
      shoppingMessage: "לקנות לשבת קילו עגבניות, 2 לחם ו-3 חלב",
      tomatoes: "עגבניות",
      kilo: 'ק"ג',
      bread: "לחם",
      milk: "חלב",
    },
    basics: {
      name: "צעדים ראשונים",
      sort: 'זו הודעה לדוגמה. לחצו על "תסדר לי".',
      calendar: "נמצא מבחן, עם תאריך ותזכורות. כאן מוסיפים אותו ליומן. בדוגמה לא נוסיף.",
      tasks: 'נמצא גם מה להביא. לחצו על "משימות".',
      end: "זהו! הדוגמה לא נשמרת. עכשיו אפשר להדביק הודעה שלכם.",
      endWithoutAi: "זהו! הדוגמה לא נשמרת. כדי לסדר הודעות שלכם, מפעילים פעם אחת את ה-AI.",
    },
    share: {
      appleName: "התקנה במסך הבית",
      apple: 'ב-Safari לוחצים על כפתור השיתוף, ואז על "הוסף למסך הבית". מעכשיו פותחים את "תסדר לי" משם.',
      name: "שיתוף ישר מוואטסאפ",
      installed: 'לא חייבים להעתיק. בוואטסאפ: לחיצה ארוכה על ההודעה, "שיתוף", ובוחרים "תסדר לי".',
      offered:
        'מתקינים פעם אחת במסך הבית. אחר כך, בוואטסאפ: לחיצה ארוכה על ההודעה, "שיתוף", ובוחרים "תסדר לי".',
      byHand:
        'פעם אחת, בתפריט של הדפדפן, לוחצים "הוספה למסך הבית". אחר כך, בוואטסאפ: לחיצה ארוכה על ההודעה, "שיתוף", ובוחרים "תסדר לי".',
    },
    ai: {
      name: "הפעלת ה-AI, עם מפתח או בלי",
      end: "ה-AI הוא שקורא את ההודעות. מפעילים אותו פעם אחת: עם מפתח אישי, או בלי מפתח דרך צ'אט חינמי.",
    },
    words: {
      name: "קניות ומשימות במילים שלך",
      sort: 'לא חייבים הודעה. כותבים מה צריך, ולוחצים על "תסדר לי".',
      shopping: "הרשימה מסודרת לפי מחלקות, עם מחיר משוער. נסו לסמן מוצר שקניתם.",
      end: "זהו! הדוגמה לא נשמרת. אותו דבר עובד גם עם משימות.",
    },
    family: {
      name: "תג לכל ילד",
      choose: "שני ילדים לדוגמה. לחצו על מי שההודעה עליו.",
      end: "זהו! השם מופיע עכשיו על האירוע ועל המשימות. את השמות שלכם מוסיפים בהגדרות.",
      action: "להוספת שמות",
    },
    reminders: {
      name: "תזכורות",
      open: 'האירוע מגיע עם תזכורות מוכנות. לחצו על "שינוי".',
      try: "בוחרים יום ושעה, ואפשר להוסיף עוד תזכורת. נסו.",
      end: "זהו! השעות הקבועות, לכל האירועים, נמצאות בהגדרות.",
      action: "להגדרות",
    },
  },
};

export type Texts = typeof he;
