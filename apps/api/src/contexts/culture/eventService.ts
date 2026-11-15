import { Prisma } from "@prisma/client";
import type { z } from "zod";
import type {
  EventDetailDTO,
  EventSummaryDTO,
  Paginated,
  RegistrationDTO,
  eventCreateSchema,
  eventQuerySchema,
  eventRegistrationSchema,
  eventUpdateSchema,
} from "@nusajejak/shared";
import { AppError, badRequest, conflict, forbidden, notFound } from "../../lib/errors.js";
import type { Db } from "../../lib/prisma.js";
import type { AuthUser } from "../../middleware/auth.js";
import { eventInclude, toEventSummary, toRegistrationDTO } from "./mappers.js";

type EventQuery = z.output<typeof eventQuerySchema>;
type EventCreate = z.output<typeof eventCreateSchema>;
type EventUpdate = z.output<typeof eventUpdateSchema>;
type RegistrationInput = z.output<typeof eventRegistrationSchema>;

/** Jumlah peserta terkonfirmasi per acara. */
export async function registeredCounts(db: Db | Prisma.TransactionClient, eventIds: string[]) {
  if (!eventIds.length) return new Map<string, number>();
  const rows = await db.eventRegistration.groupBy({
    by: ["eventId"],
    where: { eventId: { in: eventIds }, status: "CONFIRMED" },
    _sum: { participants: true },
  });
  return new Map(rows.map((r) => [r.eventId, r._sum.participants ?? 0]));
}

const canManage = (user: AuthUser, organizerId: string) => user.role === "ADMIN" || user.id === organizerId;

export class EventService {
  constructor(private db: Db) {}

  async list(q: EventQuery): Promise<Paginated<EventSummaryDTO>> {
    const now = new Date();
    const where: Prisma.CulturalEventWhereInput = { status: "PUBLISHED" };
    if (q.upcoming) where.endAt = { gte: now };
    if (q.destinationId) where.destinationId = q.destinationId;
    if (q.q) {
      where.OR = [
        { title: { contains: q.q, mode: "insensitive" } },
        { description: { contains: q.q, mode: "insensitive" } },
        { destination: { name: { contains: q.q, mode: "insensitive" } } },
      ];
    }
    const [total, rows] = await this.db.$transaction([
      this.db.culturalEvent.count({ where }),
      this.db.culturalEvent.findMany({
        where,
        include: eventInclude,
        orderBy: { startAt: "asc" },
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
    ]);
    const counts = await registeredCounts(this.db, rows.map((r) => r.id));
    return {
      items: rows.map((r) => toEventSummary(r, counts.get(r.id) ?? 0, now)),
      page: q.page,
      pageSize: q.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
    };
  }

  private async getEntity(id: string) {
    const e = await this.db.culturalEvent.findUnique({ where: { id }, include: eventInclude });
    if (!e) throw notFound("Kegiatan tidak ditemukan");
    return e;
  }

  async detail(id: string, viewer?: AuthUser): Promise<EventDetailDTO> {
    const e = await this.getEntity(id);
    const isOwner = !!viewer && canManage(viewer, e.organizerId);
    // Draf hanya terlihat oleh penyelenggara/admin.
    if (e.status === "DRAFT" && !isOwner) throw notFound("Kegiatan tidak ditemukan");
    const counts = await registeredCounts(this.db, [e.id]);
    const dto: EventDetailDTO = toEventSummary(e, counts.get(e.id) ?? 0);
    if (viewer) {
      const mine = await this.db.eventRegistration.findUnique({
        where: { eventId_userId: { eventId: e.id, userId: viewer.id } },
      });
      dto.myRegistration = mine
        ? { id: mine.id, status: mine.status, participants: mine.participants, createdAt: mine.createdAt.toISOString() }
        : null;
      dto.isOwner = isOwner;
    }
    return dto;
  }

  async create(user: AuthUser, input: EventCreate): Promise<EventDetailDTO> {
    if (input.startAt <= new Date()) throw badRequest("Waktu mulai harus di masa depan", { field: "startAt" });
    await this.assertDestination(input.destinationId);
    const e = await this.db.culturalEvent.create({
      data: { ...input, capacity: input.capacity ?? null, organizerId: user.id },
      include: eventInclude,
    });
    return { ...toEventSummary(e, 0), isOwner: true, myRegistration: null };
  }

  async update(user: AuthUser, id: string, input: EventUpdate): Promise<EventDetailDTO> {
    const e = await this.getEntity(id);
    if (!canManage(user, e.organizerId)) throw forbidden("Hanya penyelenggara kegiatan yang dapat mengubahnya");
    const startAt = input.startAt ?? e.startAt;
    const endAt = input.endAt ?? e.endAt;
    if (endAt <= startAt) throw badRequest("Waktu selesai harus setelah waktu mulai", { field: "endAt" });
    if (input.destinationId) await this.assertDestination(input.destinationId);
    if (input.capacity != null) {
      const counts = await registeredCounts(this.db, [id]);
      if ((counts.get(id) ?? 0) > input.capacity) {
        throw badRequest("Kapasitas tidak boleh lebih kecil dari jumlah peserta terdaftar", { field: "capacity" });
      }
    }
    const updated = await this.db.culturalEvent.update({ where: { id }, data: input, include: eventInclude });
    const counts = await registeredCounts(this.db, [id]);
    return { ...toEventSummary(updated, counts.get(id) ?? 0), isOwner: true };
  }

  /** Kegiatan milik penyelenggara (dasbor kontributor). Admin melihat semua. */
  async mine(user: AuthUser): Promise<EventSummaryDTO[]> {
    const rows = await this.db.culturalEvent.findMany({
      where: user.role === "ADMIN" ? {} : { organizerId: user.id },
      include: eventInclude,
      orderBy: { startAt: "desc" },
    });
    const counts = await registeredCounts(this.db, rows.map((r) => r.id));
    return rows.map((r) => toEventSummary(r, counts.get(r.id) ?? 0));
  }

  /**
   * Pendaftaran peserta. Dijalankan dalam transaksi SERIALIZABLE agar kuota tidak terlampaui
   * saat ada pendaftaran bersamaan; duplikasi dicegah oleh unique(eventId, userId).
   */
  async register(user: AuthUser, eventId: string, input: RegistrationInput): Promise<RegistrationDTO> {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.db.$transaction(
          async (tx) => {
            const e = await tx.culturalEvent.findUnique({ where: { id: eventId } });
            if (!e || e.status === "DRAFT") throw notFound("Kegiatan tidak ditemukan");
            if (e.status === "CANCELLED") throw conflict("Kegiatan ini telah dibatalkan");
            if (e.startAt <= new Date()) throw conflict("Pendaftaran sudah ditutup karena kegiatan telah dimulai");
            if (e.organizerId === user.id) throw conflict("Penyelenggara tidak dapat mendaftar ke kegiatannya sendiri");
            const existing = await tx.eventRegistration.findUnique({
              where: { eventId_userId: { eventId, userId: user.id } },
            });
            if (existing?.status === "CONFIRMED") throw conflict("Anda sudah terdaftar pada kegiatan ini");
            if (e.capacity != null) {
              const used = (await registeredCounts(tx, [eventId])).get(eventId) ?? 0;
              if (used + input.participants > e.capacity) {
                const left = Math.max(0, e.capacity - used);
                throw conflict(left === 0 ? "Kuota kegiatan sudah penuh" : `Sisa kuota hanya ${left} peserta`);
              }
            }
            const data = {
              fullName: input.fullName,
              email: input.email,
              phone: input.phone,
              participants: input.participants,
              note: input.note || null,
              status: "CONFIRMED" as const,
            };
            const reg = existing
              ? await tx.eventRegistration.update({ where: { id: existing.id }, data })
              : await tx.eventRegistration.create({ data: { ...data, eventId, userId: user.id } });
            return toRegistrationDTO(reg);
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError) {
          if (e.code === "P2002") throw conflict("Anda sudah terdaftar pada kegiatan ini");
          if (e.code === "P2034") continue; // konflik serialisasi -> ulangi
        }
        throw e;
      }
    }
    throw new AppError(503, "BUSY", "Sistem sedang sibuk, silakan coba lagi");
  }

  async cancelMyRegistration(user: AuthUser, eventId: string) {
    const reg = await this.db.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: user.id } } });
    if (!reg || reg.status === "CANCELLED") throw notFound("Pendaftaran tidak ditemukan");
    await this.db.eventRegistration.update({ where: { id: reg.id }, data: { status: "CANCELLED" } });
  }

  async myRegistrations(user: AuthUser) {
    const regs = await this.db.eventRegistration.findMany({
      where: { userId: user.id },
      include: { event: { include: eventInclude } },
      orderBy: { createdAt: "desc" },
    });
    const counts = await registeredCounts(this.db, regs.map((r) => r.eventId));
    return regs.map((r) => ({
      ...toRegistrationDTO(r),
      event: toEventSummary(r.event, counts.get(r.eventId) ?? 0),
    }));
  }

  /** Data kontak peserta — hanya untuk penyelenggara kegiatan atau admin. */
  async registrations(user: AuthUser, eventId: string): Promise<RegistrationDTO[]> {
    const e = await this.getEntity(eventId);
    if (!canManage(user, e.organizerId)) throw forbidden("Hanya penyelenggara yang dapat melihat data peserta");
    const regs = await this.db.eventRegistration.findMany({ where: { eventId }, orderBy: { createdAt: "asc" } });
    return regs.map(toRegistrationDTO);
  }

  private async assertDestination(id: string) {
    const d = await this.db.destination.findUnique({ where: { id } });
    if (!d || !d.isPublished) throw badRequest("Destinasi tidak valid", { field: "destinationId" });
  }

  /** Ringkasan publik untuk konsumen eksternal (kontrak Customer–Supplier). */
  async publicSummaries(baseUrl: string, limit = 20) {
    const now = new Date();
    const rows = await this.db.culturalEvent.findMany({
      where: { status: "PUBLISHED", endAt: { gte: now } },
      include: eventInclude,
      orderBy: { startAt: "asc" },
      take: limit,
    });
    const counts = await registeredCounts(this.db, rows.map((r) => r.id));
    return rows.map((r) => {
      const s = toEventSummary(r, counts.get(r.id) ?? 0, now);
      return {
        id: s.id,
        title: s.title,
        destinationName: s.destination.name,
        province: s.destination.province,
        startAt: s.startAt,
        endAt: s.endAt,
        spotsLeft: s.spotsLeft,
        detailUrl: `${baseUrl.replace(/\/$/, "")}/pertukaran-budaya/${s.id}`,
      };
    });
  }
}
