import { notFound } from "../lib/errors.js";
import type { Db } from "../lib/prisma.js";
import { toDestinationCard } from "../contexts/culture/mappers.js";

/** Supporting subdomain: Manajemen Favorit Pengguna. Semua operasi dibatasi pada userId pemilik sesi. */
export class FavoriteService {
  constructor(private db: Db) {}

  async list(userId: string) {
    const rows = await this.db.favorite.findMany({
      where: { userId, destination: { isPublished: true } },
      include: { destination: true },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((f) => ({ ...toDestinationCard(f.destination), savedAt: f.createdAt.toISOString() }));
  }

  async add(userId: string, destinationId: string) {
    const d = await this.db.destination.findUnique({ where: { id: destinationId } });
    if (!d || !d.isPublished) throw notFound("Destinasi tidak ditemukan");
    await this.db.favorite.upsert({
      where: { userId_destinationId: { userId, destinationId } },
      create: { userId, destinationId },
      update: {},
    });
    return toDestinationCard(d);
  }

  async remove(userId: string, destinationId: string) {
    const { count } = await this.db.favorite.deleteMany({ where: { userId, destinationId } });
    if (!count) throw notFound("Destinasi tidak ada di favorit Anda");
  }
}
