import { defineConfig } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const baseURL = "http://localhost:3137";
const databaseURL =
  process.env.SHOP_TEST_DATABASE ??
  "file:" + join(mkdtempSync(join(tmpdir(), "snakeshop-")), "test.db");
process.env.SHOP_TEST_DATABASE = databaseURL;

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 45_000,
  use: {
    baseURL,
    browserName: "chromium",
    launchOptions: { executablePath: process.env.SHOP_TEST_CHROMIUM },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "pnpm start --hostname localhost --port 3137",
    url: baseURL,
    env: {
      APP_URL: baseURL,
      DATABASE_URL: databaseURL,
      PAYMENT_MODE: "manual",
      STRIPE_SECRET_KEY: "sk_test_local_fixture",
      STRIPE_WEBHOOK_SECRET: "whsec_local_fixture",
    },
  },
});
