import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { buildTestApp, createDestination, createUser, db, loginAs, resetDb } from "../helpers.js";

const { app } = buildTestApp();

const story = (destinationId: string) => ({
  destinationId,
  title: "Kisah Tangga Batu",
  body: "Cerita ini disampaikan oleh tetua kampung tentang asal-usul tangga batu yang menghubungkan jalan raya dengan permukiman di lembah sungai.",
  source: "Wawancara dengan tetua adat, 2026",
});

describe("Kontribusi & Moderasi", () => {
  let destId: string;
  let contributor: Awaited<ReturnType<typeof createUser>>;
  let admin: Awaited<ReturnType<typeof createUser>>;
  let traveler: Awaited<ReturnType<typeof createUser>>;

  beforeAll(async () => {
    await resetDb();
    destId = (await createDestination({ slug: "dest-kontribusi" })).id;
    contributor = await createUser("CONTRIBUTOR");
    admin = await createUser("ADMIN");
    traveler = await createUser("TRAVELER");
  });

  it("kiriman kontributor berstatus PENDING dan tidak tampil publik", async () => {
    const agent = await loginAs(app, contributor.email);
    const res = await agent.post("/api/contributions").send(story(destId));
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("PENDING");
    const pub = await request(app).get(`/api/destinations/${destId}/stories`);
    expect(pub.body.items).toHaveLength(0);
    const mine = await agent.get("/api/contributions/mine");
    expect(mine.body.items).toHaveLength(1);
  });

  it("wisatawan tidak dapat mengirim kontribusi (403); validasi minimal panjang cerita", async () => {
    const t = await loginAs(app, traveler.email);
    expect((await t.post("/api/contributions").send(story(destId))).status).toBe(403);
    const c = await loginAs(app, contributor.email);
    const bad = await c.post("/api/contributions").send({ ...story(destId), body: "pendek" });
    expect(bad.status).toBe(400);
    const badUrl = await c.post("/api/contributions").send({ ...story(destId), imageUrl: "javascript:alert(1)" });
    expect(badUrl.status).toBe(400);
  });

  it("non-admin tidak dapat memoderasi", async () => {
    const c = await db.culturalContribution.findFirstOrThrow();
    const agent = await loginAs(app, contributor.email);
    expect((await agent.patch(`/api/admin/contributions/${c.id}/status`).send({ status: "PUBLISHED" })).status).toBe(403);
  });

  it("admin menerbitkan -> cerita tampil publik; menolak -> disembunyikan", async () => {
    const c = await db.culturalContribution.findFirstOrThrow();
    const a = await loginAs(app, admin.email);
    const list = await a.get("/api/admin/contributions?status=PENDING");
    expect(list.body.items).toHaveLength(1);

    const pub = await a.patch(`/api/admin/contributions/${c.id}/status`).send({ status: "PUBLISHED" });
    expect(pub.status).toBe(200);
    let stories = await request(app).get(`/api/destinations/${destId}/stories`);
    expect(stories.body.items).toHaveLength(1);
    expect(stories.body.items[0].source).toContain("Wawancara");

    const rej = await a.patch(`/api/admin/contributions/${c.id}/status`).send({ status: "REJECTED", reviewNote: "Perlu sumber tambahan" });
    expect(rej.status).toBe(200);
    stories = await request(app).get(`/api/destinations/${destId}/stories`);
    expect(stories.body.items).toHaveLength(0);
  });

  it("laporan konten: pengguna melapor, admin menyembunyikan cerita", async () => {
    const c = await db.culturalContribution.findFirstOrThrow();
    const a = await loginAs(app, admin.email);
    await a.patch(`/api/admin/contributions/${c.id}/status`).send({ status: "PUBLISHED" });
    const s = await db.culturalStory.findFirstOrThrow({ where: { contributionId: c.id } });

    const t = await loginAs(app, traveler.email);
    const rep = await t.post(`/api/destinations/${destId}/stories/${s.id}/report`).send({ reason: "Informasi ini tampaknya keliru." });
    expect(rep.status).toBe(201);
    expect((await t.post(`/api/destinations/${destId}/stories/${s.id}/report`).send({ reason: "Informasi ini tampaknya keliru." })).status).toBe(409);

    const reports = await a.get("/api/admin/reports");
    expect(reports.body.items).toHaveLength(1);
    await a.patch(`/api/admin/reports/${reports.body.items[0].id}`).send({ status: "RESOLVED", hideStory: true });
    expect((await request(app).get(`/api/destinations/${destId}/stories`)).body.items).toHaveLength(0);
  });
});

describe("Favorit & Profil", () => {
  let destId: string;
  beforeAll(async () => {
    destId = (await createDestination({ slug: "dest-favorit" })).id;
  });

  it("favorit tersimpan, idempoten, dan dapat dihapus", async () => {
    const u = await createUser();
    const agent = await loginAs(app, u.email);
    expect((await agent.post("/api/favorites").send({ destinationId: destId })).status).toBe(201);
    expect((await agent.post("/api/favorites").send({ destinationId: destId })).status).toBe(201);
    const list = await agent.get("/api/favorites");
    expect(list.body.items).toHaveLength(1);

    // bertahan setelah login ulang
    const again = await loginAs(app, u.email);
    expect((await again.get("/api/favorites")).body.items).toHaveLength(1);

    expect((await agent.delete(`/api/favorites/${destId}`)).status).toBe(204);
    expect((await agent.get("/api/favorites")).body.items).toHaveLength(0);
    expect((await agent.delete(`/api/favorites/${destId}`)).status).toBe(404);
  });

  it("pengguna tidak dapat mengubah favorit milik pengguna lain", async () => {
    const owner = await createUser();
    await db.favorite.create({ data: { userId: owner.id, destinationId: destId } });
    const attacker = await loginAs(app, (await createUser()).email);
    expect((await attacker.delete(`/api/favorites/${destId}`)).status).toBe(404);
    expect(await db.favorite.count({ where: { userId: owner.id } })).toBe(1);
    expect((await attacker.get("/api/favorites")).body.items).toHaveLength(0);
  });

  it("destinasi tidak dikenal tidak dapat difavoritkan", async () => {
    const agent = await loginAs(app, (await createUser()).email);
    expect((await agent.post("/api/favorites").send({ destinationId: "tidak-ada" })).status).toBe(404);
  });

  it("profil: ubah nama & telepon, validasi nomor, upgrade ke kontributor", async () => {
    const u = await createUser();
    const agent = await loginAs(app, u.email);
    const ok = await agent.patch("/api/profile").send({ name: "Nama Baru", phone: "081298765432" });
    expect(ok.status).toBe(200);
    expect(ok.body.user).toMatchObject({ name: "Nama Baru", phone: "081298765432" });
    expect((await agent.patch("/api/profile").send({ phone: "abc" })).status).toBe(400);
    // peran tidak dapat diubah lewat PATCH profil
    await agent.patch("/api/profile").send({ role: "ADMIN" });
    expect((await db.user.findUniqueOrThrow({ where: { id: u.id } })).role).toBe("TRAVELER");
    const up = await agent.post("/api/profile/become-contributor");
    expect(up.body.user.role).toBe("CONTRIBUTOR");
    expect((await agent.post("/api/profile/become-contributor")).status).toBe(409);
  });

  it("ganti kata sandi memerlukan kata sandi lama yang benar", async () => {
    const u = await createUser();
    const agent = await loginAs(app, u.email);
    expect((await agent.post("/api/profile/password").send({ currentPassword: "salah", newPassword: "BaruSekali9" })).status).toBe(400);
    expect((await agent.post("/api/profile/password").send({ currentPassword: "Rahasia123", newPassword: "BaruSekali9" })).status).toBe(204);
  });
});

describe("Admin", () => {
  it("hanya admin yang dapat mengelola destinasi", async () => {
    const c = await loginAs(app, (await createUser("CONTRIBUTOR")).email);
    expect((await c.get("/api/admin/destinations")).status).toBe(403);

    const a = await loginAs(app, (await createUser("ADMIN")).email);
    const body = {
      slug: "destinasi-admin",
      name: "Destinasi Admin",
      province: "Bali",
      regency: "Kabupaten Uji",
      category: "KAMPUNG_ADAT",
      summary: "Ringkasan destinasi yang dibuat oleh admin.",
      overview: "Ikhtisar destinasi yang dibuat oleh admin untuk pengujian otomatis.",
      latitude: -8.4,
      longitude: 115.3,
    };
    expect((await a.post("/api/admin/destinations").send(body)).status).toBe(201);
    expect((await a.post("/api/admin/destinations").send(body)).status).toBe(409);
    const created = await db.destination.findUniqueOrThrow({ where: { slug: "destinasi-admin" } });
    const upd = await a.patch(`/api/admin/destinations/${created.id}`).send({ isPublished: false });
    expect(upd.body.isPublished).toBe(false);
    expect((await request(app).get("/api/destinations/destinasi-admin")).status).toBe(404);
    expect((await a.get("/api/admin/overview")).status).toBe(200);
  });

  it("endpoint tidak dikenal mengembalikan 404 JSON; JSON rusak 400", async () => {
    const r = await request(app).get("/api/tidak-ada");
    expect(r.status).toBe(404);
    expect(r.body.error.code).toBe("NOT_FOUND");
    const bad = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{rusak");
    expect(bad.status).toBe(400);
  });
});
