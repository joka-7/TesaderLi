/**
 * Where the service worker leaves what Android shared into the app, for the
 * page to pick up. Runs in both, so it uses only what both have.
 */

const CACHE = "share-inbox";
const TEXT_PATH = "/share-inbox/text";
const FILE_PATH = "/share-inbox/file/";
const NAME_HEADER = "X-File-Name";

/** The manifest's `share_target.action`. */
export const SHARE_ACTION = "/share";
/** Where the page is sent after a share, so it knows to look in the inbox. */
export const SHARED_URL = "/?shared=1";

export interface SharedInput {
  readonly text: string;
  readonly files: readonly File[];
}

const FIELDS = ["title", "text", "url"] as const;

export async function putShared(form: FormData, storage: CacheStorage = caches): Promise<void> {
  await storage.delete(CACHE); // a share that was never opened must not mix with this one
  const cache = await storage.open(CACHE);
  const parts = FIELDS.map((name) => form.get(name)).filter((v): v is string => typeof v === "string" && v !== "");
  await cache.put(TEXT_PATH, new Response([...new Set(parts)].join("\n")));

  const files = form.getAll("files").filter((v): v is File => v instanceof File && v.size > 0);
  await Promise.all(
    files.map((file, index) =>
      cache.put(
        `${FILE_PATH}${index}`,
        new Response(file, {
          headers: { "Content-Type": file.type, [NAME_HEADER]: encodeURIComponent(file.name) },
        }),
      ),
    ),
  );
}

/** Take what was shared out of the inbox, leaving it empty. */
export async function takeShared(storage: CacheStorage = caches): Promise<SharedInput> {
  const cache = await storage.open(CACHE);
  const text = (await (await cache.match(TEXT_PATH))?.text()) ?? "";
  const requests = (await cache.keys()).filter((request) => new URL(request.url).pathname.startsWith(FILE_PATH));
  const files = await Promise.all(
    requests.map(async (request) => {
      const response = await cache.match(request);
      const name = decodeURIComponent(response?.headers.get(NAME_HEADER) ?? "");
      const type = response?.headers.get("Content-Type") ?? "";
      return new File(response ? [await response.blob()] : [], name, { type });
    }),
  );
  await storage.delete(CACHE);
  return { text, files };
}
