/** One person's hidden Drive folder, and Google's sign-in, as far as syncing uses them. */
export class FakeDrive {
  readonly files = new Map<string, { name: string; body: string; modifiedTime: string }>();
  account = { sub: "u1", email: "me@example.com", name: "Me" };
  /** The next Drive requests are answered with this. */
  status = 200;
  private writes = 0;

  private write(id: string, name: string, body: string): Response {
    this.files.set(id, { name, body, modifiedTime: `${++this.writes}` });
    return Response.json({ id });
  }

  readonly fetch: typeof fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    if (url.hostname === "openidconnect.googleapis.com") return Response.json(this.account);
    if (this.status !== 200) return new Response("", { status: this.status });
    const id = /\/files\/([^/]+)$/.exec(url.pathname)?.[1];
    const { method = "GET", body } = init;
    if (method === "POST") {
      const [, name = "", content = ""] = /"name":"([^"]+)"[\s\S]*?Content-Type: application\/json\r\n\r\n([\s\S]*)\r\n--/.exec(String(body)) ?? [];
      return this.write(`f${this.files.size + 1}`, name, content);
    }
    if (!id) {
      const wanted = /^name = '(.*)'$/.exec(url.searchParams.get("q") ?? "")?.[1];
      const files = [...this.files].map(([fileId, { name, modifiedTime }]) => ({ id: fileId, name, modifiedTime }));
      return Response.json({ files: files.filter(({ name }) => !wanted || name === wanted) });
    }
    const file = this.files.get(id);
    if (!file) return new Response("", { status: 404 });
    if (method === "PATCH") return this.write(id, file.name, String(body));
    if (method === "DELETE") {
      this.files.delete(id);
      return new Response(null, { status: 204 });
    }
    return url.searchParams.get("alt") === "media" ? new Response(file.body) : Response.json(file);
  };

  /** Google's script: signs in at once, or fails the way the window can. */
  readonly loadGis = async () => ({
    accounts: {
      oauth2: {
        initTokenClient: () => {
          const client = {
            callback: (_: object) => {},
            error_callback: (_: object) => {},
            requestAccessToken: () =>
              this.signInError
                ? client.error_callback({ type: this.signInError })
                : client.callback({ access_token: "token", expires_in: 3600 }),
          };
          return client;
        },
        revoke: (_: string, done: () => void) => done(),
      },
    },
  });
  signInError = "";
}
