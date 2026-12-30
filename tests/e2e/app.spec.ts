import { expect, test } from "@playwright/test";
import { addDays } from "../../src/domain/dates";
import { arrive, DATA, expectAccessible, today } from "./support";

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
  await expect(page.getByRole("heading", { name: "דחוף וקרוב" })).toBeVisible();
  await page.getByRole("button", { name: /^באיחור .*לשלם לטיול/ }).first().click();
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
