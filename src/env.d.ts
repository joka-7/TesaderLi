/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Turns the Google Calendar connection on. Public by design: it ends up in the page. */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}
