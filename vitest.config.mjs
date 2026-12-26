import { svelte } from "@sveltejs/vite-plugin-svelte";
// Pruebas de la lógica con Vitest: las de test/nucleo/ (la lógica de src/nucleo/).
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [svelte()],
  test: {
    environment: "node",
    include: ["test/nucleo/**/*.test.js"],
    globalSetup: ["test/vitest-global.mjs"],
    setupFiles: ["test/preparar-idioma.mjs"]
  }
});
