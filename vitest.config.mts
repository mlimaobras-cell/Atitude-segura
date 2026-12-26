import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";

export default defineConfig(({ mode }) => ({
  test: { include: ["tests/banco/**/*.test.ts", "src/**/*.test.ts"], env: loadEnv(mode, process.cwd(), ""), testTimeout: 20000, hookTimeout: 60000 },
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
}));
