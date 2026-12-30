import { describe, expect, it } from "vitest";
import { contactFile } from "../../src/adapters/contactFile";

describe("contactFile", () => {
  it("never gains a line from what was stored", () => {
    const card = contactFile({ id: "c", name: "A\nB", role: "x;y", phone: "1\r\nEMAIL:a@b.c" });
    expect(card.split("\r\n").filter((line) => line.startsWith("EMAIL"))).toEqual([]);
    expect(card).toContain("FN:A\\nB");
  });
});
