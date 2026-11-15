import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

const rootEnv = resolve(__dirname, "../../.env");
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const testDb = process.env.TEST_DATABASE_URL;

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: ["./tests/globalSetup.ts"],
    // file pengujian berbagi satu basis data uji -> dijalankan berurutan
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: testDb ?? "",
      JWT_SECRET: "test-secret-for-vitest-only-0123456789",
      INTEGRATIONS_OFFLINE: "false",
      OVERPASS_MIN_INTERVAL_MS: "0",
      LOG_LEVEL: "error",
    },
  },
});
