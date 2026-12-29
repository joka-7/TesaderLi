import { describe, expect, it } from "vitest";
import { backupName, readBackup, writeBackup } from "../../src/adapters/backupFile";
import { contactFile } from "../../src/adapters/contactFile";
import { callLink, eventMessage, wazeLink, whatsappChatLink, whatsappTextLink } from "../../src/adapters/messageLinks";
import { EMPTY_DATA } from "../../src/domain/appData";
import { bundle, NOW, saved, task, timed } from "../fixtures";

describe("links to other apps", () => {
  it("drive to a place, but not to a meeting on a screen", () => {
    expect(wazeLink(timed({ location: "אולם הפיס, חולון" }))).toBe(
      `https://waze.com/ul?q=${encodeURIComponent("אולם הפיס, חולון")}&navigate=yes`,
    );
    for (const location of ["Zoom", "https://meet.google.com/x", "בזום"]) expect(wazeLink(timed({ location }))).toBeUndefined();
    expect(wazeLink(timed())).toBeUndefined();
  });

  it("send one event, with what to bring to it", () => {
    const practice = timed({ location: "אולם" });
    const items = bundle({ events: [practice], tasks: [task({ eventId: "e1" }), task({ id: "t2", title: "כובע" })] });
    const text = eventMessage(items, practice, "איתי");
    expect(text).toBe("*אימון* (איתי)\nיום רביעי 30.12, 17:30\nאולם\nלהביא: מים");
    expect(new URL(whatsappTextLink(text)).searchParams.get("text")).toBe(text);
    expect(whatsappTextLink("א ב")).not.toContain("+");
  });

  it("call and chat", () => {
    expect([callLink("0501234567"), callLink("*2700")]).toEqual(["tel:+972501234567", "tel:*2700"]);
    expect([whatsappChatLink("0501234567"), whatsappChatLink("031234567")]).toEqual(["https://wa.me/972501234567", undefined]);
  });
});

describe("contactFile", () => {
  it("escapes what the format gives a meaning", () => {
    expect(contactFile({ id: "c1", name: "כהן, רונית", role: "מחנכת; ג'2", phone: "0501234567" }).split("\r\n")).toEqual([
      "BEGIN:VCARD",
      "VERSION:3.0",
      "N:;כהן\\, רונית;;;",
      "FN:כהן\\, רונית",
      "NOTE:מחנכת\\; ג'2",
      "TEL;TYPE=CELL:+972501234567",
      "END:VCARD",
      "",
    ]);
  });
});

describe("the backup", () => {
  const file = (text: string) => new File([text], "x.json");

  it("comes back as it was", async () => {
    const data = { ...EMPTY_DATA, bundles: [saved("a", { events: [timed()] })], settings: { theme: "dark" } as const };
    expect(await readBackup(file(writeBackup(data)))).toEqual(data);
    expect(backupName(NOW)).toBe("tesaderli-backup-2026-12-28.json");
  });

  it.each(["{broken", "[]", '{"app":"other"}'])("refuses %s", async (text) => {
    expect(await readBackup(file(text))).toBeUndefined();
  });
});
