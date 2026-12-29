const FORBIDDEN_IN_FILE_NAMES = /[\\/:*?"<>|]+/g;
/** Some phones read the file only after the tap is over. */
const KEEP_MS = 60_000;

/**
 * An iPhone or iPad opens a calendar file straight in its calendar. Android and
 * computers download it, and the person opens it from there.
 */
export function opensFiles(): boolean {
  const { userAgent, maxTouchPoints } = navigator;
  // An iPad says it is a Mac, but no Mac has a touch screen.
  return /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1);
}

function download(url: string, name: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.download = name.replace(FORBIDDEN_IN_FILE_NAMES, " ");
  link.click();
}

/** Download a file, on any device. */
export function saveFile(name: string, mimeType: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
  download(url, name);
  setTimeout(() => URL.revokeObjectURL(url), KEEP_MS);
}

/** Give the device a file: open it where that works, and otherwise download it under its own name. */
export function handOver(name: string, mimeType: string, text: string): void {
  if (!opensFiles()) return saveFile(name, mimeType, text);
  const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
  window.location.assign(url);
  setTimeout(() => URL.revokeObjectURL(url), KEEP_MS);
}
