import {
  AllProvidersExhaustedError,
  loadConfig,
  NoProviderConfiguredError,
  saveConfig,
  type complete,
} from "modeldispatcher-browser-agent";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dispatcherExtractor, readReply } from "../../src/adapters/dispatcherExtractor";
import { chatQuestion, instructions } from "../../src/adapters/extractionPrompt";
import { ExtractionError } from "../../src/ports/extractorPort";
import { NOW, REPLY } from "../fixtures";
import { memoryStorage } from "../memoryStorage";

const AT = { now: NOW, children: [] };
const image = { mimeType: "image/jpeg", data: "QUJD" };
const live = () => new AbortController().signal;

function extractorWith(reply: typeof complete) {
  const ask = vi.fn(reply);
  const toImages = vi.fn().mockResolvedValue({ images: [image], unreadPages: 2 });
  return { ask, extractor: dispatcherExtractor({ complete: ask, toImages }) };
}

beforeEach(() => vi.stubGlobal("localStorage", memoryStorage()));
afterEach(() => vi.unstubAllGlobals());

describe("dispatcherExtractor", () => {
  it("sends the message and its pictures, and reads the answer", async () => {
    const { ask, extractor } = extractorWith(async () => REPLY);
    const { bundle, unreadPages } = await extractor.extract({ text: "שלום", files: [] }, AT, live());

    expect(bundle.events[1]).toMatchObject({ title: "מבחן בחשבון", startDate: "2027-01-03" });
    expect(unreadPages).toBe(2);
    expect(ask.mock.calls[0]?.[1]).toEqual([{ role: "user", content: "שלום", images: [image] }]);
    expect(ask.mock.calls[0]?.[2]).toMatchObject({ jsonMode: true, maxTokens: 6000 });
  });

  it.each([
    ["no key", new NoProviderConfiguredError(), { code: "no-key" }],
    [
      "a refusal, in the provider's words",
      new AllProvidersExhaustedError([
        { provider: "gemini", error: "API key not valid" },
        { provider: "other", error: "x" },
      ]),
      { code: "provider-failed", detail: "Google Gemini: API key not valid\nother: x" },
    ],
  ])("explains %s", async (_, error, expected) => {
    const { extractor } = extractorWith(() => Promise.reject(error));
    await expect(extractor.extract({ text: "א", files: [] }, AT, live())).rejects.toMatchObject(expected);
  });

  it("passes on an error it doesn't know", async () => {
    const { extractor } = extractorWith(() => Promise.reject(new TypeError("bug")));
    await expect(extractor.extract({ text: "א", files: [] }, AT, live())).rejects.toThrow(TypeError);
  });

  it("reports a cancelled request as cancelled, not failed", async () => {
    const controller = new AbortController();
    const { extractor } = extractorWith(() => {
      controller.abort();
      return Promise.reject(new AllProvidersExhaustedError([]));
    });
    await expect(extractor.extract({ text: "א", files: [] }, AT, controller.signal)).rejects.toMatchObject({
      name: "AbortError",
    });
  });

  it("remembers the model that replaced a retired one", async () => {
    saveConfig({ providers: [{ provider: "gemini", model: "old", apiKeys: ["k"] }], ollamaUrl: "" });
    const { extractor } = extractorWith(async (_config, _messages, options) => {
      options?.onModelReplaced?.({ provider: "gemini", from: "old", to: "new" });
      return REPLY;
    });
    await extractor.extract({ text: "", files: [] }, AT, live());
    expect(loadConfig().providers[0]?.model).toBe("new");
  });
});

describe("readReply", () => {
  it("refuses a reply it can't use", () => {
    expect(() => readReply("סליחה, לא הבנתי")).toThrow(ExtractionError);
    expect(() => readReply("סליחה, לא הבנתי")).toThrow(expect.objectContaining({ code: "unusable-reply" }));
  });
});

describe("the prompt", () => {
  it("states today and the coming dates in Israel time", () => {
    const text = instructions({ now: new Date("2026-12-28T22:30:00Z"), children: [] });
    expect(text).toContain("Now: Tuesday 2026-12-29 00:30");
    expect(text).toContain("Wed 2026-12-30");
    expect(text).toContain("Sun 2027-01-03");
  });

  it("asks whom an item is for only when there are children, and names them", () => {
    expect(instructions({ now: NOW, children: ["נועה", "איתי"] })).toContain('["נועה","איתי"]');
    expect(instructions({ now: NOW, children: ["נועה"] })).toContain('"child"');
    expect(instructions(AT)).not.toContain('"child"');
  });

  it("holds the message and mentions files the user has to attach", () => {
    expect(chatQuestion("מבחן מחר", 0, AT)).toContain('"""\nמבחן מחר\n"""');
    expect(chatQuestion("מבחן מחר", 0, AT)).not.toContain("attached");
    expect(chatQuestion("", 1, AT)).toContain("attached file too");
    expect(chatQuestion("", 2, AT)).toContain("attached files too");
  });
});
