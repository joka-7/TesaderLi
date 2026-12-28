const FORBIDDEN_IN_FILE_NAMES = /[\\/:*?"<>|]+/g;

/** Save text as a file, the way a download link does. */
export function downloadText(name: string, mimeType: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name.replace(FORBIDDEN_IN_FILE_NAMES, " ");
  link.click();
  // Some phones read the file only after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
