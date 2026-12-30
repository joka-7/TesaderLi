/** What needs a real browser: reading photos and PDFs, and receiving a share. */

import { expect, test } from "@playwright/test";
import { arrive, today } from "./support";
import { addDays } from "../../src/domain/dates";

/** A one-page PDF, made by hand. */
function pdf(): Buffer {
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>",
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = body.length;
    body += `${index + 1} 0 obj${object}endobj\n`;
    return `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  const xref = body.length;
  body += `xref\n0 4\n0000000000 65535 f \n${offsets.join("")}trailer<</Size 4/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(body);
}

/** A single transparent pixel. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test("sends a photo and a PDF to the AI as pictures", async ({ page }) => {
  await arrive(page);
  await page.evaluate(() =>
    localStorage.setItem("aiConfig", JSON.stringify({ providers: [{ provider: "gemini", apiKeys: ["test"], model: "m" }] })),
  );
  await page.reload();
  const sent: string[] = [];
  const reply = { events: [{ title: "אסיפת הורים", startDate: addDays(today, 3), startTime: "19:00" }] };
  await page.route("https://generativelanguage.googleapis.com/**", async (route) => {
    sent.push(route.request().postData() ?? "");
    await route.fulfill({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] } });
  });
  await page.locator('input[accept="image/*"]').first().setInputFiles({ name: "a.png", mimeType: "image/png", buffer: PNG });
  await page.locator('input[accept="application/pdf"]').setInputFiles({ name: "a.pdf", mimeType: "application/pdf", buffer: pdf() });
  await page.locator('[data-guide="sort"]').click();
  await expect(page.getByRole("heading", { name: "אסיפת הורים" })).toBeVisible();
  expect(sent[0]?.match(/"mimeType":"image\/jpeg"/g)).toHaveLength(2);
});

test.describe("with the service worker", () => {
  test.use({ serviceWorkers: "allow" });

  test("takes what is shared into the app", async ({ page }) => {
    await arrive(page);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await page.reload(); // now the worker answers for this page
    await page.evaluate(() => {
      const form = Object.assign(document.createElement("form"), { method: "POST", action: "/share", enctype: "multipart/form-data" });
      const text = Object.assign(document.createElement("input"), { name: "text", value: "אימון ביום שלישי" });
      const files = Object.assign(document.createElement("input"), { name: "files", type: "file" });
      const transfer = new DataTransfer();
      transfer.items.add(new File(["%PDF"], "letter.pdf", { type: "application/pdf" }));
      files.files = transfer.files;
      form.append(text, files);
      document.body.append(form);
      form.submit();
    });
    await expect(page.locator("#message")).toHaveValue("אימון ביום שלישי");
    await expect(page.getByText("letter.pdf")).toBeVisible();
  });
});
