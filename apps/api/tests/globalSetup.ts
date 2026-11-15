import { execSync } from "node:child_process";
import { resolve } from "node:path";

/** Menyiapkan skema basis data uji (bersih) sebelum seluruh pengujian. */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL belum diatur (lihat .env.example)");
  if (!/test/i.test(url)) throw new Error("TEST_DATABASE_URL harus menunjuk ke basis data uji (mengandung 'test')");
  execSync("npx prisma db push --force-reset --skip-generate", {
    cwd: resolve(__dirname, "../../.."),
    env: { ...process.env, DATABASE_URL: url, PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION: "yes" },
    stdio: "pipe",
  });
}
