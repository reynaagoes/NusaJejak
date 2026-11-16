import { Router } from "express";
import { z } from "zod";
import type { StoryHighlightDTO } from "@nusajejak/shared";
import type { Container } from "../container.js";
import { parse } from "../middleware/validate.js";
import { toStoryDTO } from "../contexts/culture/mappers.js";

/** Sorotan narasi budaya terbit (hanya baca) untuk beranda. Cerita tersembunyi/belum dimoderasi tidak ikut. */
export function storyRoutes(c: Container) {
  const r = Router();
  r.get("/", async (req, res) => {
    const { limit } = parse(z.object({ limit: z.coerce.number().int().min(1).max(12).default(4) }), req.query);
    const rows = await c.db.culturalStory.findMany({
      where: { isHidden: false, destination: { isPublished: true } },
      include: {
        author: { select: { name: true } },
        destination: { select: { id: true, name: true, slug: true, province: true, coverImageUrl: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    const items: StoryHighlightDTO[] = rows.map((s) => ({ ...toStoryDTO(s), destination: s.destination }));
    res.json({ items });
  });
  return r;
}
