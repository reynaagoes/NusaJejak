import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { AppError, IntegrationError } from "../lib/errors.js";
import { logger } from "../lib/logger.js";

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: `Endpoint ${req.method} ${req.path} tidak ditemukan` } });
}

/** Penanganan galat terpusat — format respons konsisten { error: { code, message, details? } }. */
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    return;
  }
  if (err instanceof IntegrationError) {
    const status = err.kind === "rate_limited" ? 503 : err.kind === "timeout" ? 504 : 502;
    res.status(status).json({
      error: {
        code: "UPSTREAM_UNAVAILABLE",
        message: "Layanan eksternal sedang tidak tersedia. Silakan coba lagi nanti.",
        details: { provider: err.provider, kind: err.kind },
      },
    });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Data tidak ditemukan" } });
    return;
  }
  // body JSON rusak
  if (typeof err === "object" && err && "type" in err && (err as { type: string }).type === "entity.parse.failed") {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "Body JSON tidak valid" } });
    return;
  }
  logger.error("unhandled_error", { path: req.path, method: req.method, message: (err as Error)?.message, stack: (err as Error)?.stack });
  res.status(500).json({ error: { code: "INTERNAL", message: "Terjadi kesalahan pada server" } });
}
