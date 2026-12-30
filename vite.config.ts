import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

const PDFJS_ASSET = /^\/pdfjs\/(wasm|standard_fonts)\/([\w.-]+)$/;

/**
 * pdf.js fetches its image decoders (scanned pages) and its stand-in fonts by
 * file name at run time, so they are served unhashed from `/pdfjs/`.
 */
function pdfjsAssets(): Plugin {
  const root = dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json"));
  return {
    name: "pdfjs-assets",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const [, folder, file] = PDFJS_ASSET.exec(req.url?.split("?")[0] ?? "") ?? [];
        if (!folder || !file) return next();
        if (file.endsWith(".wasm")) res.setHeader("Content-Type", "application/wasm");
        res.end(readFileSync(join(root, folder, file)));
      });
    },
    generateBundle() {
      for (const folder of ["wasm", "standard_fonts"]) {
        for (const file of readdirSync(join(root, folder))) {
          if (file.startsWith("quickjs")) continue; // runs scripts inside PDFs, which this app never does
          this.emitFile({
            type: "asset",
            fileName: `pdfjs/${folder}/${file}`,
            source: readFileSync(join(root, folder, file)),
          });
        }
      }
    },
  };
}

const GOOGLE_SECTION = /<!-- (google-\w+):start -->[\s\S]*?<!-- \1:end -->/g;

/** The privacy page describes only the Google connections that the build has. */
function privacyMatchesBuild(env: Readonly<Record<string, string>>): Plugin {
  const hasDrive = Boolean(env["VITE_GOOGLE_CLIENT_ID"]?.trim());
  const has: Readonly<Record<string, boolean>> = {
    "google-drive": hasDrive,
    "google-calendar": hasDrive && env["VITE_GOOGLE_CALENDAR"]?.trim() === "1",
  };
  return {
    name: "privacy-matches-build",
    transformIndexHtml: (html) =>
      html.replace(GOOGLE_SECTION, (section: string, name: string) => (has[name] ? section : "")),
  };
}

export default defineConfig(({ mode }) => ({
  build: {
    rolldownOptions: { input: ["index.html", "privacy.html", "privacy-en.html", "privacy-fr.html"] },
  },
  plugins: [
    react(),
    tailwindcss(),
    pdfjsAssets(),
    privacyMatchesBuild(loadEnv(mode, process.cwd())),
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src/pwa",
      filename: "sw.ts",
      manifest: false, // public/manifest.webmanifest is the single source
      injectRegister: false, // registered in src/main.tsx
      injectManifest: {
        // The PDF reader is precached too: after a deploy, an open app would
        // otherwise ask the server for a file name that no longer exists.
        globPatterns: ["**/*.{js,mjs,css,html,woff2,webmanifest}", "icons/*.png"],
        globIgnores: ["pdfjs/**"],
        maximumFileSizeToCacheInBytes: 3_000_000,
      },
    }),
  ],
  test: {
    include: ["tests/**/*.test.ts"],
    coverage: {
      include: ["src/domain/**", "src/adapters/**", "src/pwa/newVersion.ts", "src/pwa/shareInbox.ts"],
    },
  },
}));
