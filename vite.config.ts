import { defineConfig } from "vite";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(fileURLToPath(import.meta.url));

const pages = [
  "index",
  "loja",
  "produto",
  "eventos",
  "evento",
  "associados",
  "diretoria",
  "galeria",
  "sobre",
  "contato",
  "admin",
  "conta",
] as const;

export default defineConfig({
  root: rootDir,
  publicDir: "public",
  base: "/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // Inline scripts use top-level await (ES2022+)
    target: "es2022",
    rollupOptions: {
      input: Object.fromEntries(
        pages.map((name) => [
          name,
          resolve(rootDir, name === "index" ? "index.html" : `${name}.html`),
        ]),
      ),
    },
  },
  server: {
    port: 5173,
    open: "/index.html",
  },
  preview: {
    port: 4173,
  },
});
