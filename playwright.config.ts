import { defineConfig, devices } from "@playwright/test";

/** The built app in a phone-sized browser; run `npm run build` first. */
export default defineConfig({
  testDir: "tests/e2e",
  use: { ...devices["Pixel 7"], baseURL: "http://localhost:4173", serviceWorkers: "block" },
  webServer: { command: "npm run preview -- --port 4173 --strictPort", url: "http://localhost:4173", reuseExistingServer: false },
});
