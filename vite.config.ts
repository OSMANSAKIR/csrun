/// <reference types="vitest/config" />
import { cpSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";

// Sorular çalışma anında fetch ile okunur, yani Vite'ın modül grafiğinde değiller.
// Bu eklenti manifest'te listelenen dosyaları ve lisansları derlemeye olduğu gibi kopyalar.
function copyRuntimeFiles(): Plugin {
  let outDir = "dist";
  return {
    name: "csrun:copy-runtime-files",
    apply: "build",
    configResolved(c) { outDir = resolve(c.root, c.build.outDir); },
    writeBundle() {
      const man = JSON.parse(readFileSync("data/manifest.json", "utf8")) as { files?: { file: string }[] };
      const files = [
        "LICENSE", "data/manifest.json", "data/LICENSE.md",
        ...(man.files ?? []).map(b => b.file),
        ...readdirSync("fonts").filter(f => f.startsWith("OFL")).map(f => "fonts/" + f)
      ];
      for (const f of files) {
        mkdirSync(dirname(join(outDir, f)), { recursive: true });
        cpSync(f, join(outDir, f));
      }
    }
  };
}

export default defineConfig({
  base: "./",                       // GitHub Pages alt klasörü, claude.ai ve yerel kopya için göreli yollar
  plugins: [copyRuntimeFiles()],
  build: { target: "es2022", modulePreload: { polyfill: false } },
  server: { port: 5174, watch: { ignored: ["**/work/**"] } },
  optimizeDeps: { entries: ["index.html"] },
  test: { include: ["tests/**/*.test.ts"], environment: "node" }
});
