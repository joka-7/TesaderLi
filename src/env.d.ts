/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Turns syncing with Google Drive on. Public by design: it ends up in the page. */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  /** `1` turns the Google Calendar connection on too, with the same client id. */
  readonly VITE_GOOGLE_CALENDAR?: string;
}
