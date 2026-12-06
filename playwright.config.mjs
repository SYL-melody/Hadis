import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./dist/tests/e2e",
  testMatch: "**/*.spec.js",
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 15_000 },
  outputDir: "test-results/electron",
  reporter: [["list"], ["json", { outputFile: "test-results/pa11/e2e-report.json" }]],
});
