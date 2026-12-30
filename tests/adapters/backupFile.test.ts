import { describe, expect, it } from "vitest";
import { readBackup, sealBackup, writeBackup } from "../../src/adapters/backupFile";
import { EMPTY_DATA } from "../../src/domain/appData";

const data = { ...EMPTY_DATA, children: [{ id: "k", name: "Noa" }] };
const file = (text: string) => new File([text], "backup.json");

describe("backup file", () => {
  it("reads a plain one back", async () => {
    expect(await readBackup(file(writeBackup(data)))).toEqual(data);
  });

  it("with a password holds nothing readable, and opens only with it", async () => {
    const sealed = await sealBackup(data, "סוד");
    expect(sealed).not.toContain("Noa");
    expect(await readBackup(file(sealed))).toBe("locked");
    expect(await readBackup(file(sealed), "other")).toBe("locked");
    expect(await readBackup(file(sealed), "סוד")).toEqual(data);
  });

  it("refuses anything else", async () => {
    expect(await readBackup(file("hello"))).toBeUndefined();
    expect(await readBackup(file("null"))).toBeUndefined();
  });
});
