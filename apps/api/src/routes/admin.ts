import { Router } from "express";
import { z } from "zod";
import {
  CONTENT_STATUSES,
  destinationAdminSchema,
  destinationAdminUpdateSchema,
  moderationSchema,
  reportResolutionSchema,
} from "@nusajejak/shared";
import { Prisma } from "@prisma/client";
import type { Container } from "../container.js";
import { conflict, notFound } from "../lib/errors.js";
import { currentUser, requireRole } from "../middleware/auth.js";
import { parse } from "../middleware/validate.js";
import { toDestinationCard } from "../contexts/culture/mappers.js";

export function adminRoutes(c: Container) {
  const r = Router();
  r.use(requireRole("ADMIN"));

  r.get("/overview", async (_req, res) => {
    const [destinations, pending, openReports, events, users, integration] = await Promise.all([
      c.db.destination.count(),
      c.db.culturalContribution.count({ where: { status: "PENDING" } }),
      c.db.contentReport.count({ where: { status: "OPEN" } }),
      c.db.culturalEvent.count({ where: { status: "PUBLISHED" } }),
      c.db.user.count(),
      c.db.integrationLog.groupBy({
        by: ["provider", "outcome"],
        where: { createdAt: { gte: new Date(Date.now() - 24 * 3600_000) } },
        _count: { _all: true },
      }),
    ]);
    res.json({
      destinations,
      pendingContributions: pending,
      openReports,
      publishedEvents: events,
      users,
      integrations24h: integration.map((i) => ({ provider: i.provider, outcome: i.outcome, count: i._count._all })),
    });
  });

  /* ---- Moderasi kontribusi ---- */
  r.get("/contributions", async (req, res) => {
    const { status } = parse(z.object({ status: z.enum(CONTENT_STATUSES).optional() }), req.query);
    res.json({ items: await c.contributions.adminList(status) });
  });

  r.patch("/contributions/:id/status", async (req, res) => {
    const input = parse(moderationSchema, req.body);
    res.json(await c.contributions.moderate(currentUser(req), req.params.id, input));
  });

  /* ---- Laporan konten ---- */
  r.get("/reports", async (_req, res) => {
    const rows = await c.db.contentReport.findMany({
      include: {
        story: { select: { id: true, title: true, isHidden: true, destination: { select: { name: true, slug: true } } } },
        reporter: { select: { name: true } },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 200,
    });
    res.json({
      items: rows.map((r) => ({
        id: r.id,
        reason: r.reason,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
        reporterName: r.reporter.name,
        story: r.story,
      })),
    });
  });

  r.patch("/reports/:id", async (req, res) => {
    const input = parse(reportResolutionSchema, req.body);
    const report = await c.db.contentReport.findUnique({ where: { id: req.params.id } });
    if (!report) throw notFound("Laporan tidak ditemukan");
    await c.db.$transaction([
      c.db.contentReport.update({ where: { id: report.id }, data: { status: input.status } }),
      ...(input.hideStory
        ? [c.db.culturalStory.update({ where: { id: report.storyId }, data: { isHidden: true } })]
        : []),
    ]);
    res.json({ ok: true });
  });

  /* ---- Kelola cerita terbit ---- */
  r.patch("/stories/:id", async (req, res) => {
    const { isHidden } = parse(z.object({ isHidden: z.boolean() }), req.body);
    await c.db.culturalStory.update({ where: { id: req.params.id }, data: { isHidden } });
    res.json({ ok: true });
  });

  /* ---- Kelola destinasi ---- */
  r.get("/destinations", async (_req, res) => {
    const rows = await c.db.destination.findMany({ orderBy: { name: "asc" } });
    res.json({ items: rows.map((d) => ({ ...toDestinationCard(d), isPublished: d.isPublished })) });
  });

  r.post("/destinations", async (req, res) => {
    const input = parse(destinationAdminSchema, req.body);
    try {
      const d = await c.db.destination.create({ data: input });
      res.status(201).json(toDestinationCard(d));
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw conflict("Slug sudah dipakai");
      throw e;
    }
  });

  r.patch("/destinations/:id", async (req, res) => {
    const input = parse(destinationAdminUpdateSchema, req.body);
    try {
      const d = await c.db.destination.update({ where: { id: req.params.id }, data: input });
      res.json({ ...toDestinationCard(d), isPublished: d.isPublished });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw conflict("Slug sudah dipakai");
      throw e;
    }
  });

  /* ---- Log integrasi (observabilitas TST) ---- */
  r.get("/integration-logs", async (_req, res) => {
    const rows = await c.db.integrationLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
    res.json({ items: rows });
  });

  return r;
}
