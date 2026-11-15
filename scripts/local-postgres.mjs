// Menjalankan PostgreSQL lokal tanpa Docker (embedded-postgres).
// Data disimpan di ./.local-pg, port 5433. Tekan Ctrl+C untuk berhenti.
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const databaseDir = resolve(".local-pg");
const port = Number(process.env.LOCAL_PG_PORT ?? 5433);
const pg = new EmbeddedPostgres({
  databaseDir,
  user: "nusajejak",
  password: "nusajejak",
  port,
  persistent: true,
});

if (!existsSync(databaseDir)) await pg.initialise();
await pg.start();
for (const db of ["nusajejak", "nusajejak_test"]) {
  try {
    await pg.createDatabase(db);
    console.log(`[local-pg] database "${db}" dibuat`);
  } catch {
    /* sudah ada */
  }
}
console.log(`[local-pg] PostgreSQL berjalan: postgresql://nusajejak:nusajejak@localhost:${port}/nusajejak`);

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 60_000);
