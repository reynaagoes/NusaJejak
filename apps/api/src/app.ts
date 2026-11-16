import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import type { Container } from "./container.js";
import { loadSession } from "./middleware/auth.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { createLimiters } from "./middleware/rateLimit.js";
import { authRoutes } from "./routes/auth.js";
import { destinationRoutes } from "./routes/destinations.js";
import { eventRoutes } from "./routes/events.js";
import { contributionRoutes } from "./routes/contributions.js";
import { favoriteRoutes } from "./routes/favorites.js";
import { profileRoutes } from "./routes/profile.js";
import { locationRoutes } from "./routes/location.js";
import { adminRoutes } from "./routes/admin.js";
import { publicRoutes } from "./routes/public.js";
import { storyRoutes } from "./routes/stories.js";

export function createApp(c: Container, opts: { rateLimit?: boolean } = {}) {
  const app = express();
  const limiters = createLimiters(opts.rateLimit ?? c.cfg.NODE_ENV !== "test");

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({ origin: c.cfg.WEB_ORIGIN.split(","), credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use(loadSession(c.db, c.cfg.JWT_SECRET));
  app.use("/api", limiters.general);

  app.get("/api/health", async (_req, res) => {
    let db = "ok";
    try {
      await c.db.$queryRaw`SELECT 1`;
    } catch {
      db = "error";
    }
    res.status(db === "ok" ? 200 : 503).json({ status: db === "ok" ? "ok" : "degraded", db, time: new Date().toISOString() });
  });

  // Batas ketat hanya untuk login/daftar (anti brute-force). /me & /logout dipanggil di setiap
  // halaman sehingga tidak boleh ikut dibatasi — jika ikut, pengguna normal terkunci setelah ~30 halaman.
  app.use(["/api/auth/login", "/api/auth/register"], limiters.auth);
  app.use("/api/auth", authRoutes(c));
  app.use("/api/destinations", destinationRoutes(c, limiters));
  app.use("/api/stories", storyRoutes(c));
  app.use("/api/events", eventRoutes(c, limiters));
  app.use("/api/contributions", contributionRoutes(c, limiters));
  app.use("/api/favorites", favoriteRoutes(c));
  app.use("/api/profile", profileRoutes(c));
  app.use("/api", locationRoutes(c, limiters));
  app.use("/api/admin", adminRoutes(c));
  app.use("/api/public/v1", publicRoutes(c));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

export type Limiters = ReturnType<typeof createLimiters>;
