import { expect, test } from "@playwright/test";
import { arrive, expectAccessible, DATA } from "./support";

test("keeps one shopping list from every message", async ({ page }) => {
  await arrive(page, DATA);
  await page.getByRole("button", { name: "כל רשימת הקניות (2)" }).click();
  await expectAccessible(page);
  await page.getByRole("checkbox", { name: /חלב/ }).check();
  await page.getByRole("button", { name: "חזרה" }).click();
  await expect(page.getByRole("button", { name: "כל רשימת הקניות (1)" })).toBeVisible();
});

test("adds by hand, deletes and brings back", async ({ page }) => {
  await arrive(page);
  await page.getByRole("button", { name: "+ הוספה ידנית" }).click();
  await expectAccessible(page);
  await page.getByRole("button", { name: "משימה" }).click();
  await page.getByRole("textbox", { name: "משימה" }).fill("להתקשר לסבתא");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByRole("checkbox", { name: "להתקשר לסבתא" })).toBeVisible();
  await page.getByRole("button", { name: /עריכת|להתקשר לסבתא/ }).last().click();
  await page.getByRole("button", { name: "מחיקת המשימה" }).click();
  await expect(page.getByRole("checkbox", { name: "להתקשר לסבתא" })).toHaveCount(0);
  await page.getByRole("button", { name: "להחזיר" }).click();
  await expect(page.getByRole("checkbox", { name: "להתקשר לסבתא" })).toBeVisible();
});

test("shows undated tasks and searches", async ({ page }) => {
  await arrive(page, DATA);
  await expect(page.getByRole("heading", { name: "בלי תאריך" })).toBeVisible();
  await page.getByRole("searchbox").fill("סופר");
  await expect(page.getByRole("button", { name: /^קניות לסופר/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^הודעה מהכיתה/ })).toHaveCount(0);
});

test("moves between tabs with arrows, the way Hebrew runs", async ({ page }) => {
  await arrive(page, DATA);
  await page.getByRole("button", { name: /^הודעה מהכיתה/ }).click();
  const tabs = page.getByRole("tab");
  await tabs.nth(1).click();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(0)).toBeFocused();
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
});

test("opens the privacy page in the chosen language", async ({ page }) => {
  await arrive(page, { ...DATA, settings: { language: "fr" } });
  await page.getByRole("link", { name: "Confidentialité" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Confidentialité dans TesaderLi");
  await expectAccessible(page);
});
