import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { addDays, israelNow } from "../../src/domain/dates";

const today = israelNow(new Date()).date;

const DATA = {
  version: 2,
  bundles: [
    {
      id: "b1",
      createdAt: new Date().toISOString(),
      title: "הודעה מהכיתה",
      events: [],
      tasks: [{ id: "t1", title: "לשלם לטיול", category: "payment", dueDate: addDays(today, -3), completed: false }],
      contacts: [],
      shopping: [],
      skipped: 0,
    },
  ],
};

/** Someone who already uses the app, through a free chat, with what `data` holds. */
async function arrive(page: Page, data: unknown = { version: 2, bundles: [] }): Promise<void> {
  await page.addInitScript((stored) => {
    if (sessionStorage.getItem("seeded")) return; // a reload keeps what the test changed
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("tesaderli.data", stored);
    localStorage.setItem("tesaderli.guide", JSON.stringify({ isOffered: true, tried: [] }));
    localStorage.setItem("aiExternalChatFavorite", "chatgpt");
  }, JSON.stringify(data));
  await page.goto("/");
}

async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test("sorts a message through a free chat", async ({ page }) => {
  await arrive(page);
  await expectAccessible(page);
  await page.getByRole("textbox").fill("מבחן בחשבון");
  await page.locator('[data-guide="sort"]').click();
  const reply = { title: "מהכיתה", events: [{ title: "חשבון", category: "exam", startDate: addDays(today, 5) }] };
  await page.getByRole("textbox").last().fill(JSON.stringify(reply));
  await page.getByRole("button", { name: "תסדר לי", exact: true }).click();
  await expect(page.getByRole("heading", { name: "📝 חשבון" })).toBeVisible();
  await expectAccessible(page);
});

test("shows an overdue task, and removes its message for good", async ({ page }) => {
  await arrive(page, DATA);
  await expect(page.getByRole("heading", { name: "באיחור" })).toBeVisible();
  await page.getByRole("button", { name: /לשלם לטיול/ }).click();
  await page.getByRole("button", { name: "מחיקת ההודעה" }).click();
  await expectAccessible(page);
  await page.getByRole("button", { name: "מחיקה", exact: true }).click();
  await expect(page.getByText("הודעה מהכיתה")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("textbox")).toBeVisible();
  await expect(page.getByText("הודעה מהכיתה")).toHaveCount(0);
});

test("settings are accessible in the dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await arrive(page, DATA);
  await page.getByRole("button", { name: "הגדרות" }).click();
  await expectAccessible(page);
});
