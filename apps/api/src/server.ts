import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { buildContainer } from "./container.js";
import { logger } from "./lib/logger.js";
import { getPrisma } from "./lib/prisma.js";

const cfg = loadConfig();
const db = getPrisma();
const app = createApp(buildContainer(db, cfg));

const server = app.listen(cfg.API_PORT, () => {
  logger.info("api_started", { port: cfg.API_PORT, env: cfg.NODE_ENV, offline: cfg.INTEGRATIONS_OFFLINE });
});

const shutdown = async () => {
  server.close();
  await db.$disconnect();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
