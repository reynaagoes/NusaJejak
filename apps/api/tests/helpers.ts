import bcrypt from "bcryptjs";
import request from "supertest";
import type { Role } from "@nusajejak/shared";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { buildContainer } from "../src/container.js";
import { MemoryCache } from "../src/lib/cache.js";
import type { FetchLike } from "../src/lib/http.js";
import { getPrisma } from "../src/lib/prisma.js";

export const db = getPrisma();
export const PASSWORD = "Rahasia123";
const hash = bcrypt.hashSync(PASSWORD, 4);

/** Fetch tiruan yang dapat diatur per pengujian. */
export function createFakeFetch() {
  let handler: FetchLike = async () => {
    throw new Error("fake fetch belum diatur");
  };
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchImpl: FetchLike = (url, init) => {
    calls.push({ url, init });
    return handler(url, init);
  };
  return {
    fetchImpl,
    calls,
    set(h: FetchLike) {
      handler = h;
      calls.length = 0;
    },
  };
}

export function buildTestApp(fake = createFakeFetch()) {
  const cfg = loadConfig({ ...process.env, EXTERNAL_TIMEOUT_MS: "800" });
  const c = buildContainer(db, cfg, { fetchImpl: fake.fetchImpl, cache: new MemoryCache(), retryBaseMs: 1, persistLogs: false });
  return { app: createApp(c, { rateLimit: false }), fake, container: c };
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export async function resetDb() {
  await db.$transaction([
    db.contentReport.deleteMany(),
    db.culturalStory.deleteMany(),
    db.culturalContribution.deleteMany(),
    db.eventRegistration.deleteMany(),
    db.culturalEvent.deleteMany(),
    db.favorite.deleteMany(),
    db.transitPoint.deleteMany(),
    db.externalSource.deleteMany(),
    db.destinationImage.deleteMany(),
    db.destination.deleteMany(),
    db.integrationCache.deleteMany(),
    db.integrationLog.deleteMany(),
    db.user.deleteMany(),
  ]);
}

let seq = 0;
export async function createUser(role: Role = "TRAVELER", name = "Pengguna Uji") {
  seq++;
  return db.user.create({
    data: { email: `user${seq}-${Date.now()}@test.local`, name, role, passwordHash: hash },
  });
}

/** Membuat agent supertest yang sudah masuk (cookie sesi tersimpan). */
export async function loginAs(app: Parameters<typeof request.agent>[0], email: string) {
  const agent = request.agent(app);
  const res = await agent.post("/api/auth/login").send({ email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`login gagal: ${res.status} ${JSON.stringify(res.body)}`);
  return agent;
}

export async function createDestination(over: Partial<{ name: string; slug: string; province: string; category: "KAMPUNG_ADAT" | "SITUS_SEJARAH" | "KERAJINAN"; isPublished: boolean }> = {}) {
  seq++;
  return db.destination.create({
    data: {
      slug: over.slug ?? `destinasi-${seq}`,
      name: over.name ?? `Destinasi Uji ${seq}`,
      province: over.province ?? "Jawa Barat",
      regency: "Kabupaten Uji",
      category: over.category ?? "KAMPUNG_ADAT",
      summary: "Ringkasan destinasi uji untuk pengujian otomatis.",
      overview: "Ikhtisar destinasi uji yang cukup panjang untuk keperluan pengujian otomatis.",
      etiquette: ["Hormati warga"],
      latitude: -7.36,
      longitude: 107.99,
      isPublished: over.isPublished ?? true,
      isSample: true,
    },
  });
}

export async function createEvent(organizerId: string, destinationId: string, over: Partial<{ capacity: number | null; status: "DRAFT" | "PUBLISHED" | "CANCELLED"; startInDays: number }> = {}) {
  const start = new Date(Date.now() + (over.startInDays ?? 7) * 86400_000);
  return db.culturalEvent.create({
    data: {
      organizerId,
      destinationId,
      title: "Kegiatan Uji Budaya",
      description: "Deskripsi kegiatan uji yang cukup panjang untuk memenuhi validasi.",
      meetingPoint: "Balai desa",
      startAt: start,
      endAt: new Date(start.getTime() + 2 * 3600_000),
      capacity: over.capacity === undefined ? 5 : over.capacity,
      status: over.status ?? "PUBLISHED",
    },
  });
}

export const validRegistration = {
  fullName: "Peserta Uji",
  email: "peserta@test.local",
  phone: "081234567890",
  participants: 1,
  agree: true,
};
