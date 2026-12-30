/** The backup is the stored data as it is. The AI key and Google's sign-in are kept elsewhere, so they can't be in it. */

import { israelNow } from "../domain/dates";
import type { AppData } from "../domain/appData";
import { readAppData } from "../domain/storedData";

export const BACKUP_MIME_TYPE = "application/json";
/** Far more than a real backup holds. */
const MAX_BYTES = 10_000_000;
const ITERATIONS = 600_000;

export function backupName(now: Date): string {
  return `tesaderli-backup-${israelNow(now).date}.json`;
}

export function writeBackup(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

const toBase64 = (bytes: Uint8Array): string => btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
const fromBase64 = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

async function keyOf(password: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** The backup encrypted with a password. */
export async function sealBackup(data: AppData, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(writeBackup(data));
  const sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyOf(password, salt), plain);
  return JSON.stringify({ tesaderli: "sealed", salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(sealed)) });
}

async function unseal({ salt, iv, data }: Record<string, unknown>, password: string): Promise<unknown> {
  const key = await keyOf(password, fromBase64(String(salt)));
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(String(iv)) }, key, fromBase64(String(data)));
  return JSON.parse(new TextDecoder().decode(plain));
}

/** `undefined` when the file isn't a backup of this app; `locked` when it needs another password. */
export async function readBackup(file: File, password = ""): Promise<AppData | "locked" | undefined> {
  if (file.size > MAX_BYTES) return undefined;
  try {
    const held = JSON.parse(await file.text()) as Record<string, unknown> | null;
    if (held?.["tesaderli"] !== "sealed") return readAppData(held);
    if (!password) return "locked";
    try {
      return readAppData(await unseal(held, password));
    } catch {
      return "locked";
    }
  } catch {
    return undefined;
  }
}
