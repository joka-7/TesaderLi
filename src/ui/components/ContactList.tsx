import { CONTACT_MIME_TYPE, contactFile } from "../../adapters/contactFile";
import { callLink, whatsappChatLink } from "../../adapters/messageLinks";
import type { ContactItem } from "../../domain/models";
import { phoneLabel } from "../../domain/phone";
import { handOver } from "../handOver";

export function ContactList({ contacts }: { readonly contacts: readonly ContactItem[] }) {
  return (
    <>
      <ul className="space-y-2.5">
        {contacts.map((contact) => {
          const { id, name, role, phone } = contact;
          const chat = phone && whatsappChatLink(phone);
          return (
            <li key={id} className="card">
              <h2 className="text-base font-bold">{name}</h2>
              {role && <p className="text-muted">{role}</p>}
              {phone && name !== phoneLabel(phone) && (
                <p>
                  <bdi dir="ltr">{phoneLabel(phone)}</bdi>
                </p>
              )}
              <div className="mt-2.5 grid auto-cols-fr grid-flow-col gap-2">
                {phone && (
                  <a href={callLink(phone)} className="btn-outline px-1 text-sm">
                    חיוג
                  </a>
                )}
                {chat && (
                  <a href={chat} target="_blank" rel="noreferrer" className="btn-outline px-1 text-sm">
                    וואטסאפ
                  </a>
                )}
                <button
                  type="button"
                  className="btn-outline px-1 text-sm"
                  onClick={() => handOver(`${name}.vcf`, CONTACT_MIME_TYPE, contactFile(contact))}
                >
                  שמירה בטלפון
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="px-1 text-sm text-muted">
        שום דבר לא נשמר באנשי הקשר שלך בלי לחיצה. "שמירה בטלפון" מכינה כרטיס, ופותחים אותו כדי לשמור.
      </p>
    </>
  );
}
