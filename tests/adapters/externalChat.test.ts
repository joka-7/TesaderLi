import { describe, expect, it, vi } from "vitest";
import { chatOpening, copyText } from "../../src/adapters/externalChat";

describe("chatOpening", () => {
  it("puts the question in the address where the chat takes one", () => {
    const { url, isPrefilled } = chatOpening("chatgpt", "מה מחר?", false);
    expect(isPrefilled).toBe(true);
    expect(new URL(url).searchParams.get("q")).toBe("מה מחר?");
  });

  it("says that Gemini opens empty", () => {
    expect(chatOpening("geminiApp", "מה מחר?", false)).toEqual({
      name: "Gemini",
      url: "https://gemini.google.com/app",
      isPrefilled: false,
    });
  });

  it("opens an empty chat when files have to be attached first, or the address gets too long", () => {
    expect(chatOpening("chatgpt", "מה מחר?", true)).toMatchObject({ url: "https://chatgpt.com/", isPrefilled: false });
    expect(chatOpening("chatgpt", "א".repeat(2000), false).isPrefilled).toBe(false);
  });
});

describe("copyText", () => {
  const clipboard = (writeText: () => Promise<void>) => ({ clipboard: { writeText } as unknown as Clipboard });

  it("says whether the text was copied", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    expect(await copyText("א", clipboard(writeText))).toBe(true);
    expect(writeText).toHaveBeenCalledWith("א");
    expect(await copyText("א", clipboard(() => Promise.reject(new Error("blocked"))))).toBe(false);
    expect(await copyText("א", {})).toBe(false);
  });
});
