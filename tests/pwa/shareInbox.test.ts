import { describe, expect, it } from "vitest";
import { putShared, takeShared } from "../../src/pwa/shareInbox";

/** The parts of Cache Storage the inbox uses. */
function memoryCaches(): CacheStorage {
  const stores = new Map<string, Map<string, Response>>();
  const keyOf = (request: RequestInfo | URL) =>
    new URL(request instanceof Request ? request.url : request, "https://app.test").href;
  return {
    async open(name: string) {
      const store = stores.get(name) ?? new Map<string, Response>();
      stores.set(name, store);
      return {
        put: async (request: RequestInfo | URL, response: Response) => void store.set(keyOf(request), response),
        match: async (request: RequestInfo | URL) => store.get(keyOf(request))?.clone(),
        keys: async () => [...store.keys()].map((url) => new Request(url)),
      };
    },
    delete: async (name: string) => stores.delete(name),
  } as unknown as CacheStorage;
}

function form(fields: Record<string, string>, files: File[] = []): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  for (const file of files) data.append("files", file);
  return data;
}

describe("the share inbox", () => {
  it("hands over text and files once", async () => {
    const storage = memoryCaches();
    const flyer = new File(["pixels"], "הזמנה.jpg", { type: "image/jpeg" });
    const letter = new File(["pdf"], "letter.pdf", { type: "application/pdf" });
    await putShared(form({ title: "", text: "מבחן מחר" }, [flyer, letter]), storage);

    const shared = await takeShared(storage);
    expect(shared.text).toBe("מבחן מחר");
    expect(shared.files.map((f) => [f.name, f.type])).toEqual([
      ["הזמנה.jpg", "image/jpeg"],
      ["letter.pdf", "application/pdf"],
    ]);
    expect(await shared.files[0]?.text()).toBe("pixels");
    expect(await takeShared(storage)).toEqual({ text: "", files: [] });
  });

  it("joins title, text and link without repeating them", async () => {
    const storage = memoryCaches();
    await putShared(form({ title: "הזמנה", text: "הזמנה", url: "https://example.com" }), storage);
    expect((await takeShared(storage)).text).toBe("הזמנה\nhttps://example.com");
  });

  it("forgets a share that was never opened", async () => {
    const storage = memoryCaches();
    await putShared(form({}, [new File(["a"], "a.png", { type: "image/png" })]), storage);
    await putShared(form({ text: "חדש" }), storage);
    expect(await takeShared(storage)).toEqual({ text: "חדש", files: [] });
  });
});
