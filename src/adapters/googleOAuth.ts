/** The part of Google Identity Services this app uses, loaded only when it is needed. */

const SCRIPT_URL = "https://accounts.google.com/gsi/client";

export interface TokenResponse {
  readonly access_token?: string;
  /** Seconds. */
  readonly expires_in?: number | string;
  readonly scope?: string;
  readonly error?: string;
  readonly error_description?: string;
}

export interface TokenClientConfig {
  readonly client_id: string;
  readonly scope: string;
  readonly prompt: "" | "select_account";
  readonly login_hint?: string;
  readonly callback: (response: TokenResponse) => void;
  readonly error_callback: (error: { readonly type: string }) => void;
}

export interface GoogleOAuth {
  initTokenClient(config: TokenClientConfig): { requestAccessToken(): void };
  hasGrantedAllScopes(response: TokenResponse, ...scopes: readonly string[]): boolean;
  revoke(token: string, done: (response: { readonly successful: boolean }) => void): void;
}

declare global {
  interface Window {
    readonly google?: { readonly accounts?: { readonly oauth2?: GoogleOAuth } };
  }
}

let loading: Promise<GoogleOAuth> | null = null;

/** Google doesn't allow a copy of its script, so it comes from its own address. */
export function loadGoogleOAuth(): Promise<GoogleOAuth> {
  loading ??= new Promise<GoogleOAuth>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      const oauth = window.google?.accounts?.oauth2;
      if (oauth) resolve(oauth);
      else reject(new Error("Google's sign-in script loaded without its sign-in part"));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("Google's sign-in script didn't load"));
    };
    document.head.append(script);
  }).catch((error: unknown) => {
    loading = null; // offline now doesn't mean offline at the next tap
    throw error;
  });
  return loading;
}
