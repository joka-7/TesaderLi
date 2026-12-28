const FORBIDDEN_IN_FILE_NAMES = /[\\/:*?"<>|]+/g;

/** Phones and tablets open a file in the app it belongs to; a computer can only save it. */
export function opensFiles(): boolean {
  return window.matchMedia("(pointer: coarse)").matches;
}

function save(url: string, name: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.download = name.replace(FORBIDDEN_IN_FILE_NAMES, " ");
  link.click();
}

/** Give the device a file: a phone opens it (a calendar file in its calendar), a computer saves it. */
export function handOver(name: string, mimeType: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
  if (opensFiles()) window.location.assign(url);
  else save(url, name);
  // Some phones read the file only after this returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
