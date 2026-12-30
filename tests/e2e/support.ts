import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { addDays, israelNow } from "../../src/domain/dates";

export const today = israelNow(new Date()).date;

const message = (id: string, title: string, over: object) => ({
  id,
  createdAt: new Date().toISOString(),
  title,
  events: [],
  tasks: [],
  contacts: [],
  shopping: [],
  skipped: 0,
  ...over,
});
const item = (name: string) => ({ id: "s1", name, amount: 1, department: "dairy", bought: false });

export const DATA = {
  version: 2,
  bundles: [
    message("b1", "הודעה מהכיתה", {
      tasks: [
        { id: "t1", title: "לשלם לטיול", category: "payment", dueDate: addDays(today, -3), completed: false },
        { id: "t2", title: "להחתים טופס", category: "action", completed: false },
      ],
      shopping: [item("חלב")],
    }),
    message("b2", "קניות לסופר", { shopping: [item("גבינה")] }),
  ],
};

/** Someone who already uses the app, through a free chat, with what `data` holds. */
export async function arrive(page: Page, data: unknown = { version: 2, bundles: [] }): Promise<void> {
  await page.addInitScript((stored) => {
    if (sessionStorage.getItem("seeded")) return; // a reload keeps what the test changed
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("tesaderli.data", stored);
    localStorage.setItem("tesaderli.guide", JSON.stringify({ isOffered: true, tried: [] }));
    localStorage.setItem("aiExternalChatFavorite", "chatgpt");
  }, JSON.stringify(data));
  await page.goto("/");
}

export async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}
