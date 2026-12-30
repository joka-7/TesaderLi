import type { ContactItem } from "../domain/models";
import { internationalPhone } from "../domain/phone";

const escapeText = (text: string): string => text.replace(/[\\;,]/g, "\\$&").replace(/\r\n|\r|\n/g, "\\n");

export const CONTACT_MIME_TYPE = "text/vcard;charset=utf-8";

/** A vCard 3.0, which both Android and iPhones add to their contacts. */
export function contactFile({ name, role, phone }: ContactItem): string {
  return `${[
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:;${escapeText(name)};;;`,
    `FN:${escapeText(name)}`,
    ...(role ? [`NOTE:${escapeText(role)}`] : []),
    ...(phone ? [`TEL;TYPE=CELL:${escapeText(internationalPhone(phone))}`] : []),
    "END:VCARD",
  ].join("\r\n")}\r\n`;
}
