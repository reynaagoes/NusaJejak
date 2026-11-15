import { Router } from "express";
import { z } from "zod";
import type { Container } from "../container.js";
import { parse } from "../middleware/validate.js";

/**
 * Kontrak publik untuk konsumen eksternal (relasi Customer–Supplier dengan tim
 * Wisata Terkurasi Bali). Hanya ringkasan kegiatan terbit — tanpa data peserta.
 * Versi dikunci di path (/api/public/v1) agar perubahan internal tidak merusak konsumen.
 */
export function publicRoutes(c: Container) {
  const r = Router();
  r.get("/activities", async (req, res) => {
    const { limit } = parse(z.object({ limit: z.coerce.number().int().min(1).max(50).default(20) }), req.query);
    const items = await c.events.publicSummaries(c.cfg.WEB_ORIGIN.split(",")[0]!, limit);
    res.set("Cache-Control", "public, max-age=300");
    res.json({ version: "1", generatedAt: new Date().toISOString(), items });
  });
  return r;
}
