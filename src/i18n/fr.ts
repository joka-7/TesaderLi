import type { SpokenUnit } from "../domain/models";
import type { Texts } from "./he";
import { INSTALLED_NAME, isolated } from "./isolated";

const WEEKDAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"] as const;
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."] as const;
const UNITS: Readonly<Record<SpokenUnit, string>> = { minutes: "minute", hours: "heure", days: "jour", weeks: "semaine" };

const short = (day: number, month: number): string => `${day === 1 ? "1er" : day} ${MONTHS[month - 1] ?? ""}`;
/** "1 tâche", "2 tâches" */
const count = (amount: number, one: string): string => `${amount} ${one}${amount > 1 ? "s" : ""}`;

const SHARE = `dans WhatsApp : appui long sur le message, « Partager », puis « ${isolated(INSTALLED_NAME)} ».`;

/** French puts a space before these marks and inside its quotes, and a line may not break there. */
const spaced = (text: string): string => text.replace(/ (?=[?!:»])|(?<=«) /g, "\u00a0");

/** The same texts with those spaces, also in what the functions return. */
function typeset<T>(value: T): T {
  if (typeof value === "string") return spaced(value) as T;
  if (typeof value === "function") return ((...given: unknown[]) => spaced(value(...given))) as T;
  if (Array.isArray(value)) return value.map(typeset) as T;
  return Object.fromEntries(Object.entries(value as object).map(([key, inner]) => [key, typeset(inner)])) as T;
}

export const fr = typeset<Texts>({
  direction: "ltr",
  locale: "fr-FR",
  privacyUrl: "/privacy-fr.html",
  appName: "TesaderLi",
  sort: "Organiser",

  back: "Retour",
  cancel: "Annuler",
  change: "Modifier",
  close: "Fermer",
  done: "Terminé",
  save: "Enregistrer",
  add: "Ajouter",
  open: "Ouvrir",
  send: "Envoyer",
  wait: "Un instant…",
  settings: "Réglages",
  allDay: "Toute la journée",
  allDayShort: "Journée",
  hour: "Heure",
  edit: (title) => `Modifier ${title}`,
  remove: (name) => `Retirer ${name}`,

  dates: {
    today: "Aujourd'hui",
    yesterday: "Hier",
    short,
    long: (weekday, day, month) => `${WEEKDAYS[weekday] ?? ""} ${short(day, month)}`,
    allDay: "toute la journée",
    days: (from, to) => `du ${from} au ${to}`,
    hours: (from, to) => `${from} à ${to}`,
  },

  freeChat: {
    titleKeyed: "Un chat gratuit, même avec une clé",
    howKeyed: "Sur l’écran d’accueil, appuyez sur « Demander à une IA externe », puis collez-y la réponse.",
    title: "Pas de clé, ou trop compliqué ? On peut s’en passer",
    how: "Copiez le message dans un chat gratuit, puis collez la réponse ici.",
    choose: "Quel chat utiliser ?",
    eachTime: "Choisir chaque fois",
    next: (name: string | null) => (name ? `${name} est choisi. Triez un message et le chat s’ouvre.` : "Choisissez un chat, puis triez un message."),
    withKey: "Vous avez une clé ? Le tri se fait ici",
    explain: "Qu’est-ce qu’une clé, et combien ça coûte ?",
    answers: [
      ["Qu’est-ce qu’une clé ?", "Un code personnel donné par le site d’un service d’IA, comme Google. Avec elle, l’application interroge l’IA pour vous."],
      ["Combien ça coûte ?", "Google Gemini et Groq ont une clé gratuite, avec un nombre limité de questions."],
      ["Et un modèle ?", "La version de l’IA qui vous répond. Une est déjà choisie, inutile de la changer."],
    ] as readonly (readonly [string, string])[],
    more: "D’autres mots de l’IA, sur un autre site ↗",
    keyNote: "La clé reste sur ce téléphone, et n’est envoyée qu’à son propre service.",
    addAnother: "Ajouter une clé",
  },
  reminders: {
    atStart: "Au début",
    beforeStart: "Avant le début",
    beforeDay: "Avant le jour",
    howMany: "Combien",
    whichUnit: "Unité de temps",
    unitNames: { minutes: "minutes", hours: "heures", days: "jours", weeks: "semaines" },
    invalid: (max: number) => `Saisissez un nombre de 1 à ${max}.`,
    before: (amount, unit) => `${count(amount, UNITS[unit])} avant`,
    sameDay: "le jour même",
    at: (day, time) => `${day} à ${time}`,
    all: (labels) =>
      labels.length === 1 ? `Rappel ${labels[0]}` : `Rappels ${labels.slice(0, -1).join(", ")} et ${labels.at(-1)}`,
    none: "Pas de rappel",
    passed: "L'heure du rappel est passée",
    whichDay: "Quel jour",
    whichHour: "À quelle heure",
    howLongBefore: "Combien de temps avant",
    remove: "Retirer le rappel",
    add: "+ Ajouter un rappel",
  },

  bundle: {
    events: (amount) => count(amount, "événement"),
    shopping: "Liste de courses",
    allDone: "Tout est fait",
    tasksLeft: (amount) => `${count(amount, "tâche")} à faire`,
  },

  tasks: {
    words: { payment: "Payer", equipment: "Apporter", action: "À faire" },
    calendarTitle: { payment: "Payer : ", equipment: "Apporter : ", action: "" },
    headings: { payment: "Paiements", equipment: "À apporter", action: "À faire" },
    bringTo: (event) => `À apporter : ${event}`,
    until: (day, time) => `Avant ${day}${time ? ` à ${time}` : ""}`,
    forEvent: (event, day) => `Pour ${event}, ${day}`,
    bringList: (things) => `À apporter : ${things}`,
    toCalendar: "Ajouter à l'agenda",
    toKandone: "Envoyer à KanDOne",
    title: "Tâche",
    dueDate: "Date limite",
    remove: "Supprimer la tâche",
  },

  shopping: {
    departments: {
      produce: "Fruits et légumes",
      bakery: "Pain et viennoiseries",
      dairy: "Produits laitiers et œufs",
      meat: "Viande et poisson",
      pantry: "Épicerie",
      frozen: "Surgelés",
      drinks: "Boissons",
      cleaning: "Entretien et maison",
      pharmacy: "Hygiène et pharmacie",
      other: "Divers",
    },
    shekels: (amount) => `${amount.replace(".", ",")} ₪`,
    about: (cost) => `Environ ${cost}`,
    addPrice: "Ajouter un prix",
    editItem: (name, cost) => `${name} : ${cost}, modifier`,
    product: "Article",
    amount: (unit) => `Quantité${unit ? ` (${isolated(unit)})` : ""}`,
    priceOf: (unit) => `Prix ${unit ? `pour 1 ${isolated(unit)}` : "à l'unité"}, ₪`,
    priceKept: "Un prix que vous corrigez est gardé pour les prochaines listes.",
    remove: "Supprimer l'article",
    total: "Total",
    estimates: "Les prix marqués « Environ » sont une estimation de l'IA, pas les prix d'un magasin.",
    unpriced: (amount) => (amount === 1 ? "1 article n'a pas de prix." : `${amount} articles n'ont pas de prix.`),
  },

  home: {
    withKey: (names: string) => `✓ Clé IA configurée (${names})`,
    noKey: "Pas de clé IA",
    noKeyChat: (chat: string) => `Pas de clé IA, le tri passe par ${chat}`,
    toSettings: "Ajouter une clé",
    askOutside: "Demander à une IA externe ↗",
    question: "Que faut-il organiser ?",
    placeholder: "Collez un message, ou écrivez des tâches et une liste de courses avec vos mots. Vous pouvez préciser ce que c’est et pour qui",
    image: "Image",
    camera: "Photo",
    files: "Fichiers joints",
    reading: "Un instant, je lis…",
    unsynced: "Des changements ne sont pas encore dans Google Drive",
    sync: "Synchroniser",
    previous: "Déjà organisé",
    shareHint:
      "Sur Android, une fois l'application sur l'écran d'accueil, vous pouvez aussi partager ici directement depuis WhatsApp.",
    privacy: "Confidentialité",
    upcoming: "À venir",
    whose: "Pour qui afficher",
    everyone: "Tous",
    overdue: "En retard",
    undated: "Sans date",
    search: "Rechercher",
    noMatches: "Aucun résultat.",
    showAll: "Tout afficher",
    shoppingList: (count) => `Liste de courses (${count})`,
    addByHand: "+ Ajouter à la main",
    nothingAhead: "Rien de prévu ici.",
    whole: "Voir toute la suite",
  },

  app: {
    nothingFound: "Je n'ai trouvé ici ni événement, ni tâche, ni course, ni contact.",
    noDateFound:
      "J'ai trouvé un événement, mais sans date, et aucun événement enregistré ne lui correspond. Vous pouvez ajouter une date et réessayer.",
    saveFailed:
      "Je n'ai pas pu enregistrer sur ce téléphone. Ce qui vient de changer sera perdu à la fermeture de l'application.",
    newVersion: "Une nouvelle version de l'application est disponible",
    update: "Mettre à jour",
  },

  result: {
    title: "Ce que j'ai trouvé",
    events: (amount) => `Agenda (${amount})`,
    tasks: (amount) => `Tâches (${amount})`,
    shopping: (amount) => `Courses (${amount})`,
    contacts: (amount) => `Contacts (${amount})`,
    deleteMessage: "Supprimer ce message",
    deleteQuestion: "Supprimer ce message et tout ce qui y a été trouvé ?",
    deleteNote: "Ce qui est déjà dans votre agenda y reste.",
    noEvents: "Aucun événement ici",
    noTasks: "Aucune tâche ici",
    skipped: (amount) =>
      amount === 1
        ? "1 élément est revenu sans date ou sans titre, et n'est pas affiché."
        : `${amount} éléments sont revenus sans date ou sans titre, et ne sont pas affichés.`,
    unreadPages: (amount) =>
      amount === 1
        ? "Le PDF est long : la dernière page n'a pas été lue."
        : `Le PDF est long : les ${amount} dernières pages n'ont pas été lues.`,
    whose: "Qui concerne ce message ?",
    share: "Partager sur WhatsApp",
    shared: "Seul ce qui n'est pas encore coché est envoyé",
    copied: "La liste est copiée, vous pouvez la coller dans WhatsApp",
    listCopied: "La liste est copiée",
    shareFailed: "Je n'ai pas pu partager depuis ce navigateur",
    allBought: "Tout est acheté",
    allToKandone: "Tout vers KanDOne",
    firstToKandone: (amount) => `Les ${amount} premières vers KanDOne`,
    allInOneFile: "Tout dans un fichier d'agenda, avec les rappels",
    fileOpens: "S'ouvre dans l'agenda du téléphone",
    fileDownloads: "Le fichier se télécharge, et vous l'ouvrez pour l'ajouter à l'agenda",
    trip: "On dirait un voyage. Il peut devenir un programme jour par jour.",
    planTrip: "Planifier dans AppMyTrip",
    adding: "Un instant, j'ajoute…",
    allAdded: "Tout est dans l'agenda",
    addAll: "Tout ajouter à l'agenda",
    orFile: "Ou en fichier (.ics)",
  },

  event: {
    addToGoogle: "Ajouter à Google Agenda",
    googleReminder: "Google utilise le rappel par défaut de votre agenda.",
    remindersInFileOnly: "Les rappels choisis ici ne passent que par le fichier.",
    remindersInFile: (reminders) => `Dans le fichier : ${reminders}.`,
    openFile: "Ou ouvrir un fichier d'agenda",
    downloadFile: "Ou télécharger un fichier d'agenda",
    withReminders: ", avec les rappels",
    noHour: "Aucune heure trouvée dans le message",
    waze: "Y aller avec Waze",
    whatsapp: "Envoyer sur WhatsApp",
    file: "Fichier agenda",
    studyPlan: "Programme d'étude dans StepByLearn",
    meeting: "Organiser dans Az Kavanu",
    title: "Titre",
    date: "Date",
    start: "Début",
    end: "Fin",
    place: "Lieu",
    notes: "Notes",
    remove: "Supprimer l'événement",
    whose: "Pour qui",
    unmarked: "Non précisé",
  },

  changes: {
    label: "Changement d'un événement enregistré",
    what: {
      date: { changed: "et la date a changé", update: "Modifier la date" },
      time: { changed: "et l'heure a changé", update: "Modifier l'heure" },
      place: { changed: "et le lieu a changé", update: "Modifier le lieu" },
    },
    several: { changed: "et les détails ont changé", update: "Modifier les détails" },
    known: (title, changed) => `Vous avez déjà « ${isolated(title)} », ${changed}`,
    was: (before, after) => `Avant : ${isolated(before)}. Maintenant : ${isolated(after)}.`,
    now: (after) => `Maintenant : ${isolated(after)}.`,
    keepBoth: "Garder les deux",
    updated: (title) => `« ${isolated(title)} » a été mis à jour ici.`,
    fixCalendar: "S'il est déjà dans votre agenda, il faut le corriger là-bas.",
    openSaved: "Voir l'événement mis à jour",
  },

  contacts: {
    call: "Appeler",
    whatsapp: "WhatsApp",
    save: "Enregistrer",
    note: "Rien n'est ajouté à vos contacts sans votre accord. « Enregistrer » prépare une fiche, que vous ouvrez pour l'ajouter au téléphone.",
  },

  setup: {
    title: "Comment activer l'IA",
    intro: "La première fois, vous choisissez une façon de faire. Vous pourrez changer dans les réglages.",
    hasKey: "J'ai une clé",
    keyText: "Gemini, OpenAI, Claude ou Groq. La clé reste uniquement sur votre téléphone.",
    addKey: "Ajouter une clé",
    noKey: "Je n'ai pas de clé",
    chatText:
      "On passe par un chat gratuit : vous copiez la question, vous l'envoyez dans le chat et vous collez la réponse ici.",
    whichChat: "Quel chat ?",
    useChat: "Continuer avec un chat gratuit",
    privacy: "Le message et l'image vont uniquement au service choisi. L'application n'a pas de serveur.",
  },

  chat: {
    title: "Chat gratuit",
    step1: "1. Envoyez la question dans le chat",
    prefilled: "La question passe dans le chat, et elle est aussi copiée. Si le chat s'ouvre vide, collez-la.",
    empty: "Le bouton copie la question, et le chat s'ouvre vide. Ensuite :",
    longPress: "Appuyez longuement sur la zone de texte.",
    paste: "Choisissez « Coller ».",
    attach: "Joignez les fichiers, ils ne passent pas tout seuls :",
    sendIt: "Envoyez.",
    open: (name) => `Ouvrir ${name}`,
    copyAndOpen: (name) => `Copier la question et ouvrir ${name}`,
    copyAgain: "Copier à nouveau",
    changeChat: "Changer de chat",
    copied: "✓ La question est copiée, vous pouvez la coller dans le chat.",
    copyBlocked: "Le navigateur a bloqué la copie. Vous pouvez copier la question ici :",
    question: "La question pour le chat",
    step2: "2. Collez la réponse ici",
    replyPlaceholder: "Toute la réponse, telle quelle",
    wrongReply: "Ce n'est pas la réponse attendue. Copiez toute la réponse du chat et collez-la à nouveau.",
  },

  preferences: {
    groups: { help: "Aide et installation", display: "Affichage", family: "Enfants et rappels", ai: "IA et applications", backup: "Synchro et sauvegarde", myApps: "Mes applications", about: "À propos" },
    guideHint: "Ce que contient l'application, et comment l'utiliser",
    explainShow: "Expliquer tous les réglages",
    textSize: "Taille du texte",
    textSizes: { small: "Petite", normal: "Normale", large: "Grande" },
    textSizeHint: "Change la taille du texte sur tous les écrans.",
    code: "Code",
    allApps: "Toutes les applications",
    allAppsUse: "Ce que fait chaque application, avec un lien",
    credit: "Créé par joka-7",
    language: "Langue",
    translateItems: "Traduire aussi les événements et les tâches",
    translateItemsHint:
      "Dès le prochain message, l'IA les écrit en français, même si le message est dans une autre langue. Le lieu et les noms des contacts restent comme dans le message.",
    reminders: "Rappels",
    remindersNote:
      "Un changement ici vaut pour les nouveaux messages. Pour un événement déjà là, modifiez-le sur sa fiche.",
    exam: "Événement d’une journée",
    examHint: "Par exemple un contrôle, une sortie ou des vacances. Vaut aussi pour un contrôle avec une heure.",
    timed: "Événement avec une heure",
    ai: "IA et clés",
    aiKeys: (names) => `${names}, la clé reste sur ce téléphone`,
    aiChat: (name) => `Sans clé, avec ${name}`,
    aiMissing: "Pas encore configurée",
    theme: "Apparence",
    themes: { system: "Comme le téléphone", light: "Clair", dark: "Sombre" },
    apps: "Envoi vers d'autres applications",
    appsNote:
      "Un bouton n'apparaît que là où il est utile. Seul un appui transmet les détails, et vous confirmez dans l'autre application avant tout enregistrement.",
    appNames: { kandone: "KanDOne", azkavanu: "Az Kavanu", stepbylearn: "StepByLearn", appmytrip: "AppMyTrip" },
    appUses: {
      kandone: "Tâches",
      azkavanu: "Cours de Torah ou étude à deux",
      stepbylearn: "Programme d'étude pour un contrôle",
      appmytrip: "Préparer un voyage en famille",
    },
    family: "Enfants",
    childName: "Prénom de l'enfant",
    name: "Prénom",
    familyNote:
      "Les prénoms aident à relier chaque événement au bon enfant. Ils sont envoyés à l'IA avec le message.",
    guide: "Petit guide",
    install: "Installer sur l'écran d'accueil",
    installAction: "Installer",
    installed: "L'application est installée.",
    installApple: "Dans Safari : le bouton de partage, puis « Sur l'écran d'accueil ».",
    installByHand:
      "Dans le menu du navigateur : « Installer l'application » ou « Ajouter à l'écran d'accueil ».",
    feedback: "Votre avis par e-mail",
    privacy: "Confidentialité",
    website: "Site",
  },

  backup: {
    title: "Sauvegarde et restauration",
    note: "Un fichier avec tout ce qui est gardé ici : événements, tâches, courses, contacts et réglages. La clé d'IA n'est pas dans le fichier.",
    save: "Sauvegarder",
    restore: "Restaurer",
    password: "Mot de passe du fichier (facultatif)",
    passwordNote: "Avec un mot de passe, le fichier est chiffré. Un mot de passe oublié est irrécupérable.",
    locked: "Le fichier est verrouillé. Saisissez le bon mot de passe et choisissez à nouveau le fichier.",
    restored: "✓ La sauvegarde est restaurée, avec ce qui était déjà là.",
    unreadable: "Ce n'est pas un fichier de sauvegarde TesaderLi, ou il est abîmé.",
  },

  byHand: {
    addItem: "Ajouter un article",
    title: "Ajouter à la main",
    what: "Que faut-il ajouter",
    event: "Événement",
    task: "Tâche",
    item: "Course",
    shoppingTitle: "Liste de courses",
  },
  undo: {
    removed: "Supprimé",
    undo: "Annuler",
  },

  crash: {
    title: "Un problème est survenu",
    note: "Ce qui est enregistré sur le téléphone n'a pas été effacé. Vous pouvez rouvrir l'application, ou d'abord enregistrer une sauvegarde.",
    reopen: "Rouvrir",
  },

  deletion: {
    button: "Supprimer toutes les données",
    question: "Supprimer toutes les données de ce téléphone ?",
    note: "Les événements, tâches, courses, contacts, réglages et la clé d'IA seront supprimés. C'est définitif, alors mieux vaut faire une sauvegarde avant.",
    driveNote: "Ce qui est dans Google Drive y reste, et reviendra si vous vous reconnectez.",
    confirm: "Supprimer",
  },

  drive: {
    title: "Synchroniser avec Google Drive",
    note: "Ce qui est gardé ici apparaîtra aussi sur vos autres appareils, et ne sera pas perdu. C'est rangé dans un dossier caché de votre Drive, et l'application ne voit pas vos autres fichiers. La clé d'IA n'est pas synchronisée.",
    expired: "La connexion a expiré. Les changements restent sur le téléphone, et seront synchronisés après un appui.",
    behind: "Des changements ne sont pas encore synchronisés.",
    syncedAt: (time) => `Synchronisé à ${time}.`,
    connected: "Connecté.",
    connect: "Connecter Google Drive",
    syncNow: "Synchroniser",
    signInAndSync: "Se connecter et synchroniser",
    erase: "Supprimer de Drive",
    eraseQuestion:
      "Supprimer ce que l'application a mis dans Drive, et se déconnecter ? Ce qui est sur ce téléphone reste, et un autre appareil encore connecté l'enregistrera à nouveau.",
  },

  account: {
    connected: "Connecté",
    disconnect: "Déconnecter",
  },

  calendar: {
    title: "Connecter Google Agenda",
    experimental: "Expérimental",
    main: "Agenda principal",
    own: `Un appui met les événements dans votre agenda « ${isolated(INSTALLED_NAME)} », avec les rappels choisis.`,
    single: "Les événements iront dans un seul agenda, avec les rappels.",
    several: (amount) => `Pour chaque événement, vous choisissez l'un des ${amount} agendas, avec les rappels.`,
    alsoExisting: "Choisir aussi des agendas existants",
    refresh: "Actualiser la liste des agendas",
    note: "Une fois connecté, « Ajouter à l'agenda » enregistre l'événement en un appui, avec les rappels choisis ici. Sans connexion, tout continue comme d'habitude.",
    connectOwn: `Un nouvel agenda nommé ${isolated(INSTALLED_NAME)}`,
    ownNote: "L'application crée son propre agenda, et ne voit pas les autres.",
    connectExisting: "Mes agendas existants",
    existingNote:
      "L'application demandera à voir la liste des agendas et à modifier des événements. Elle ajoute seulement ceux que vous choisissez, et ne lit pas les autres.",
    leftAtGoogle: "Déconnecté ici. Pour retirer aussi l'autorisation chez Google :",
    connections: "Les applications connectées à votre compte",
    calendar: "Agenda",
    add: "Ajouter à l'agenda",
    update: "Mettre à jour dans l'agenda",
    addAgain: "Ajouter à nouveau",
    heldBy: (names) => `✓ Dans l'agenda ${isolated(names)}`,
    noLateReminder: "Un rappel le jour même de l'événement ne passe pas dans l'agenda connecté.",
  },

  errors: {
    unknown: "Un problème est survenu. Vous pouvez réessayer.",
    extraction: {
      "no-key": "Aucune clé d'IA n'est encore configurée.",
      "provider-failed": "Le service d'IA n'a pas répondu.",
      "unusable-reply": "La réponse de l'IA est coupée ou n'a pas le bon format. Vous pouvez réessayer.",
      "unreadable-image": "Je n'ai pas pu ouvrir l'image. Vous pouvez faire une capture d'écran et la joindre.",
      "unreadable-pdf": "Je n'ai pas pu ouvrir le PDF. Il est peut-être protégé par un mot de passe ou abîmé.",
    },
    calendar: {
      "popup-blocked": "Le navigateur a bloqué la fenêtre de Google. Un nouvel appui devrait l'ouvrir.",
      "not-completed": "La connexion à Google n'est pas allée au bout.",
      "permissions-missing":
        "Google n'a pas donné toutes les autorisations. Reconnectez-vous et cochez ce qu'il affiche.",
      "calendar-gone":
        "Cet agenda n'existe plus chez Google. Vous pouvez vous déconnecter dans les réglages, puis vous reconnecter.",
      expired: "La connexion à Google a expiré. Un nouvel appui la rétablira.",
      offline: "Pas de connexion à Google. Réessayez quand vous aurez internet.",
      refused: "Google n'a pas accepté la demande.",
    },
    cloud: {
      "popup-blocked": "Le navigateur a bloqué la fenêtre de Google. Un nouvel appui devrait l'ouvrir.",
      "not-completed": "La connexion à Google n'est pas allée au bout.",
      expired: "La connexion à Google a expiré. Un appui sur « Synchroniser » la rétablira.",
      offline: "Pas de connexion à Google. Réessayez quand vous aurez internet.",
      "other-account":
        "Les données de ce téléphone ont été synchronisées avec un autre compte Google, donc je ne les ai pas reliées à celui-ci. Vous pouvez vous connecter à l'ancien compte, ou faire une sauvegarde, supprimer toutes les données, puis vous connecter.",
      refused:
        "Google Drive n'a pas accepté la demande. Si Google a demandé une autorisation, cochez-la en vous connectant.",
    },
  },

  handOff: {
    examOn: (day, year) => `Pour un contrôle le ${day} ${year}.`,
    material: (material) => `Au programme : ${material}`,
  },

  guide: {
    label: "Guide",
    offer: "Envie d'essayer ? Trois étapes sur un message d'exemple, une demi-minute.",
    start: "Commencer",
    notNow: "Pas maintenant",
    menu: "Que peut-on essayer d'autre ?",
    more: "Quoi d'autre ?",
    tried: "✓ Essayé",
    counter: (step, steps) => `${step} sur ${steps}`,
    exit: "Quitter",
    understood: "Compris",
    finished: "J'ai fini",
    activate: "Activer l'IA",
    sample: {
      bundle: "Nouvelles de la classe",
      exam: "Contrôle de maths",
      material: "Les fractions",
      equipment: ["Cahier", "Règle"],
      message: (day) =>
        `Chers parents, ${day} il y aura un contrôle de maths sur les fractions. Merci d'apporter un cahier et une règle.`,
      children: ["Noa", "Yotam"],
      shopping: "Courses du week-end",
      shoppingMessage: "Pour le week-end : un kilo de tomates, 2 pains et 3 laits",
      tomatoes: "Tomates",
      kilo: "kg",
      bread: "Pain",
      milk: "Lait",
    },
    basics: {
      name: "Premiers pas",
      sort: "Voici un message d'exemple. Appuyez sur « Organiser ».",
      calendar:
        "Un contrôle a été trouvé, avec une date et des rappels. Ici, on l'ajoute à l'agenda. On n'ajoutera pas l'exemple.",
      tasks: "Ce qu'il faut apporter a aussi été trouvé. Appuyez sur « Tâches ».",
      end: "C'est tout ! L'exemple n'est pas enregistré. Vous pouvez maintenant coller votre message.",
      endWithoutAi:
        "C'est tout ! L'exemple n'est pas enregistré. Pour organiser vos messages, activez l'IA une fois.",
    },
    share: {
      appleName: "Installer sur l'écran d'accueil",
      apple: `Dans Safari, appuyez sur le bouton de partage, puis sur « Sur l'écran d'accueil ». Ensuite, ouvrez « ${isolated(INSTALLED_NAME)} » de là.`,
      name: "Partager directement depuis WhatsApp",
      installed: `Pas besoin de copier. Il suffit d'aller ${SHARE}`,
      offered: `Installez-la une fois sur l'écran d'accueil. Ensuite, ${SHARE}`,
      byHand: `Une seule fois, dans le menu du navigateur, appuyez sur « Ajouter à l'écran d'accueil ». Ensuite, ${SHARE}`,
    },
    ai: {
      name: "Activer l'IA, avec ou sans clé",
      end: "C'est l'IA qui lit les messages. On l'active une fois : avec sa propre clé, ou sans clé par un chat gratuit.",
    },
    words: {
      name: "Courses et tâches avec vos mots",
      sort: "Pas besoin de message. Écrivez ce qu'il vous faut, puis appuyez sur « Organiser ».",
      shopping: "La liste est rangée par rayon, avec un prix estimé. Essayez de cocher un article acheté.",
      end: "C'est tout ! L'exemple n'est pas enregistré. Cela marche aussi pour les tâches.",
    },
    family: {
      name: "Une étiquette par enfant",
      choose: "Deux enfants d'exemple. Appuyez sur celui que le message concerne.",
      end: "C'est tout ! Le prénom apparaît maintenant sur l'événement et sur les tâches. Vous ajoutez les vôtres dans les réglages.",
      action: "Ajouter des prénoms",
    },
    reminders: {
      name: "Rappels",
      open: "L'événement arrive avec des rappels prêts. Appuyez sur « Modifier ».",
      try: "Choisissez un jour et une heure, et ajoutez un rappel si vous voulez. Essayez.",
      end: "C'est tout ! Les heures habituelles, pour tous les événements, sont dans les réglages.",
      action: "Aller aux réglages",
    },
  },
});
