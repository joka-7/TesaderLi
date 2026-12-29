import { describe, expect, it } from "vitest";
import { internationalPhone, phoneLabel, readPhone, whatsappDigits } from "../../src/domain/phone";

describe("phone numbers", () => {
  it.each([
    ["050-1234567", "0501234567", "050-123-4567", "972501234567"],
    ["+972 (0)50 123 4567", "0501234567", "050-123-4567", "972501234567"],
    ["972501234567", "0501234567", "050-123-4567", "972501234567"],
    ["03-1234567", "031234567", "03-123-4567", undefined],
    ["1-800-123-456", "1800123456", "1800-123-456", undefined],
    ["*2700", "*2700", "*2700", undefined],
    ["0044 20 7946 0958", "+442079460958", "+442079460958", "442079460958"],
  ])("reads %s", (text, stored, label, whatsapp) => {
    expect(readPhone(text)).toBe(stored);
    expect(phoneLabel(stored)).toBe(label);
    expect(whatsappDigits(stored)).toBe(whatsapp);
  });

  it.each(["", "אין", "12", "2026-12-30"])("finds none in %j", (text) => {
    expect(readPhone(text)).toBeUndefined();
  });

  it("adds the country code only to local numbers", () => {
    expect([internationalPhone("0501234567"), internationalPhone("*2700")]).toEqual(["+972501234567", "*2700"]);
  });
});
