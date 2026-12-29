/** Phone numbers the way Israeli messages write them. */

const COUNTRY = "972";

/** "0501234567" for any way of writing an Israeli number; "+44…" stays international, "*2700" as it is. */
export function readPhone(text: string): string | undefined {
  const compact = text.trim().replace(/[^\d+*]/g, "");
  if (/^\*\d{3,6}$/.test(compact)) return compact;
  const local = compact.replace(new RegExp(`^(?:\\+|00)?${COUNTRY}0?`), "0");
  if (/^0\d{8,9}$/.test(local) || /^1[78]00\d{6}$/.test(local)) return local;
  const international = compact.replace(/^00/, "+");
  return /^\+\d{8,15}$/.test(international) ? international : undefined;
}

/** "050-123-4567" */
export function phoneLabel(phone: string): string {
  if (/^0\d{9}$/.test(phone)) return `${phone.slice(0, 3)}-${phone.slice(3, 6)}-${phone.slice(6)}`;
  if (/^0\d{8}$/.test(phone)) return `${phone.slice(0, 2)}-${phone.slice(2, 5)}-${phone.slice(5)}`;
  if (/^1\d{9}$/.test(phone)) return `${phone.slice(0, 4)}-${phone.slice(4, 7)}-${phone.slice(7)}`;
  return phone;
}

/** With the country code, so a number saved in the phone also works abroad. Short and toll-free ones have none. */
export function internationalPhone(phone: string): string {
  return /^0\d+$/.test(phone) ? `+${COUNTRY}${phone.slice(1)}` : phone;
}

/** The digits WhatsApp's links take; `undefined` for a number that can't be on WhatsApp. */
export function whatsappDigits(phone: string): string | undefined {
  return /^(05\d{8}|\+\d+)$/.test(phone) ? internationalPhone(phone).slice(1) : undefined;
}
