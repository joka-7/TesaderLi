import { describe, expect, it, vi } from "vitest";
import { checklistMessage, shareText } from "../../src/adapters/whatsappShare";
import { bundle, task, timed } from "../fixtures";

describe("checklistMessage", () => {
  it("lists what isn't ticked yet, by group", () => {
    const text = checklistMessage(
      bundle({
        events: [timed()],
        tasks: [
          task({ eventId: "e1", completed: true }),
          task({ id: "t2", title: "נעליים", eventId: "e1" }),
          task({ id: "t3", title: "85 ₪", category: "payment" }),
        ],
      }),
    );
    expect(text).toBe("*להביא לאימון*\n☐ נעליים (יום רביעי 30.12)\n\n*תשלומים*\n☐ 85 ₪");
  });

  it("is empty when all is done", () => {
    expect(checklistMessage(bundle({ tasks: [task({ completed: true })] }))).toBe("");
  });
});

describe("shareText", () => {
  const rejects = (name: string) => vi.fn().mockRejectedValue(new DOMException("", name));
  const clipboard = (writeText = vi.fn().mockResolvedValue(undefined)) => ({ writeText }) as unknown as Clipboard;

  it("opens the share sheet", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    expect(await shareText("א", { share })).toBe("shared");
    expect(share).toHaveBeenCalledWith({ text: "א" });
  });

  it("copies nothing when the user closes the sheet", async () => {
    const target = clipboard();
    expect(await shareText("א", { share: rejects("AbortError"), clipboard: target })).toBe("cancelled");
    expect(target.writeText).not.toHaveBeenCalled();
  });

  it.each([
    ["no share sheet", {}],
    ["a share sheet that fails", { share: rejects("NotAllowedError") }],
  ])("copies when there is %s", async (_, target) => {
    expect(await shareText("א", { ...target, clipboard: clipboard() })).toBe("copied");
  });

  it("says so when it can't copy either", async () => {
    expect(await shareText("א", {})).toBe("failed");
    expect(await shareText("א", { clipboard: clipboard(rejects("NotAllowedError")) })).toBe("failed");
  });
});
