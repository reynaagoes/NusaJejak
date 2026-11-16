import type { Prisma } from "@prisma/client";
import { REGIONS, type DestinationDetailDTO, type DestinationQuery, type Paginated, type DestinationCardDTO } from "@nusajejak/shared";
import { notFound } from "../../lib/errors.js";
import type { Db } from "../../lib/prisma.js";
import { toDestinationCard, toEventSummary, toStoryDTO, eventInclude } from "./mappers.js";
import { registeredCounts } from "./eventService.js";

export class DestinationService {
  constructor(private db: Db) {}

  async list(q: DestinationQuery): Promise<Paginated<DestinationCardDTO>> {
    const where: Prisma.DestinationWhereInput = { isPublished: true };
    if (q.q) {
      where.OR = [
        { name: { contains: q.q, mode: "insensitive" } },
        { regency: { contains: q.q, mode: "insensitive" } },
        { province: { contains: q.q, mode: "insensitive" } },
        { summary: { contains: q.q, mode: "insensitive" } },
      ];
    }
    if (q.province) where.province = { equals: q.province, mode: "insensitive" };
    else if (q.region) {
      const provinces = REGIONS.find((r) => r.id === q.region)?.provinces ?? [];
      where.province = { in: [...provinces], mode: "insensitive" };
    }
    if (q.category) where.category = q.category;

    const [total, rows] = await this.db.$transaction([
      this.db.destination.count({ where }),
      this.db.destination.findMany({
        where,
        orderBy: [{ name: "asc" }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
    ]);
    return {
      items: rows.map(toDestinationCard),
      page: q.page,
      pageSize: q.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
    };
  }

  async facets() {
    const [provinces, categories] = await Promise.all([
      this.db.destination.groupBy({
        by: ["province"],
        where: { isPublished: true },
        _count: { _all: true },
        orderBy: { province: "asc" },
      }),
      this.db.destination.groupBy({
        by: ["category"],
        where: { isPublished: true },
        _count: { _all: true },
        orderBy: { category: "asc" },
      }),
    ]);
    return {
      provinces: provinces.map((p) => ({ value: p.province, count: p._count._all })),
      categories: categories.map((c) => ({ value: c.category, count: c._count._all })),
    };
  }

  /** Menerima id atau slug. Destinasi tidak terbit hanya terlihat oleh admin. */
  async findEntity(idOrSlug: string, opts: { includeUnpublished?: boolean } = {}) {
    const d = await this.db.destination.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    });
    if (!d || (!d.isPublished && !opts.includeUnpublished)) throw notFound("Destinasi tidak ditemukan");
    return d;
  }

  async detail(idOrSlug: string, viewer?: { id: string; role: string }): Promise<DestinationDetailDTO> {
    const d = await this.findEntity(idOrSlug, { includeUnpublished: viewer?.role === "ADMIN" });
    const now = new Date();
    const [images, stories, events, fav] = await Promise.all([
      this.db.destinationImage.findMany({ where: { destinationId: d.id }, orderBy: { sortOrder: "asc" } }),
      this.db.culturalStory.findMany({
        where: { destinationId: d.id, isHidden: false },
        include: { author: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      }),
      this.db.culturalEvent.findMany({
        where: { destinationId: d.id, status: "PUBLISHED", endAt: { gte: now } },
        include: eventInclude,
        orderBy: { startAt: "asc" },
        take: 6,
      }),
      viewer
        ? this.db.favorite.findUnique({ where: { userId_destinationId: { userId: viewer.id, destinationId: d.id } } })
        : null,
    ]);
    const counts = await registeredCounts(this.db, events.map((e) => e.id));
    return {
      ...toDestinationCard(d),
      overview: d.overview,
      etiquette: d.etiquette,
      latitude: d.latitude,
      longitude: d.longitude,
      wikipediaTitle: d.wikipediaTitle,
      images: images.map((i) => ({ id: i.id, url: i.url, caption: i.caption, credit: i.credit })),
      stories: stories.map(toStoryDTO),
      upcomingEvents: events.map((e) => toEventSummary(e, counts.get(e.id) ?? 0, now)),
      ...(viewer ? { isFavorite: !!fav } : {}),
    };
  }
}
