import { defineConfig, devices } from "@playwright/test";

/** Percorre o aplicativo compilado, em tela de celular, contra o Supabase local recém-criado. */
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  use: { ...devices["Pixel 7"], baseURL: "http://localhost:3100", locale: "pt-BR", timezoneId: "America/Sao_Paulo", screenshot: "only-on-failure", launchOptions: process.env.CHROME ? { executablePath: process.env.CHROME } : {} },
  outputDir: "test-results",
  webServer: { command: "npx next start -p 3100", url: "http://localhost:3100/offline", reuseExistingServer: false },
});
