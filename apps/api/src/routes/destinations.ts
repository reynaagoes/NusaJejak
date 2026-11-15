import { Router } from "express";
import { destinationQuerySchema, reportSchema } from "@nusajejak/shared";
import type { Limiters } from "../app.js";
import type { Container } from "../container.js";
import { conflict, notFound } from "../lib/errors.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { parse } from "../middleware/validate.js";
import { toStoryDTO } from "../contexts/culture/mappers.js";

export function destinationRoutes(c: Container, limiters: Limiters) {
  const r = Router();

  r.get("/", async (req, res) => {
    res.json(await c.destinations.list(parse(destinationQuerySchema, req.query)));
  });

  r.get("/facets", async (_req, res) => {
    res.json(await c.destinations.facets());
  });

  r.get("/:id", async (req, res) => {
    res.json(await c.destinations.detail(String(req.params.id), req.user));
  });

  r.get("/:id/stories", async (req, res) => {
    const d = await c.destinations.findEntity(String(req.params.id));
    const stories = await c.db.culturalStory.findMany({
      where: { destinationId: d.id, isHidden: false },
      include: { author: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json({ items: stories.map(toStoryDTO) });
  });

  /** Referensi sejarah eksternal (Wikipedia) — melalui ACL. */
  r.get("/:id/reference", limiters.external, async (req, res) => {
    const d = await c.destinations.findEntity(String(req.params.id));
    res.json(await c.references.forDestination(d));
  });

  /**
   * Akses lokasi & transit — Cultural Narrative Context (consumer) meminta data
   * dari Location & Transit Access Context (supplier) via LocationReference.
   */
  r.get("/:id/access", limiters.external, async (req, res) => {
    const d = await c.destinations.findEntity(String(req.params.id));
    res.json(
      await c.location.getAccess({ id: d.id, name: d.name, latitude: d.latitude, longitude: d.longitude }),
    );
  });

  /** Laporan konten tidak pantas pada cerita budaya. */
  r.post("/:id/stories/:storyId/report", requireAuth, limiters.forms, async (req, res) => {
    const user = currentUser(req);
    const { reason } = parse(reportSchema, req.body);
    const story = await c.db.culturalStory.findFirst({
      where: { id: String(req.params.storyId), isHidden: false, destination: { OR: [{ id: String(req.params.id) }, { slug: String(req.params.id) }] } },
    });
    if (!story) throw notFound("Cerita tidak ditemukan");
    const existing = await c.db.contentReport.findUnique({
      where: { storyId_reporterId: { storyId: story.id, reporterId: user.id } },
    });
    if (existing) throw conflict("Anda sudah melaporkan cerita ini");
    await c.db.contentReport.create({ data: { storyId: story.id, reporterId: user.id, reason } });
    res.status(201).json({ ok: true });
  });

  return r;
}
