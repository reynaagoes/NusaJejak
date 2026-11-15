import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { buildTestApp, createDestination, createEvent, createUser, db, loginAs, resetDb, validRegistration } from "../helpers.js";

const { app } = buildTestApp();

describe("Papan Pertukaran Budaya", () => {
  let destId: string;
  let contributor: Awaited<ReturnType<typeof createUser>>;
  let other: Awaited<ReturnType<typeof createUser>>;
  let traveler: Awaited<ReturnType<typeof createUser>>;

  beforeAll(async () => {
    await resetDb();
    destId = (await createDestination()).id;
    contributor = await createUser("CONTRIBUTOR", "Komunitas A");
    other = await createUser("CONTRIBUTOR", "Komunitas B");
    traveler = await createUser("TRAVELER");
  });

  const future = (days: number) => new Date(Date.now() + days * 86400_000).toISOString();
  const payload = () => ({
    destinationId: destId,
    title: "Lokakarya Anyaman",
    description: "Belajar menganyam bersama perajin lokal selama dua jam penuh.",
    meetingPoint: "Balai desa",
    startAt: future(5),
    endAt: future(5.1),
    capacity: 3,
  });

  it("kontributor dapat membuat kegiatan", async () => {
    const agent = await loginAs(app, contributor.email);
    const res = await agent.post("/api/events").send(payload());
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ title: "Lokakarya Anyaman", registeredCount: 0, spotsLeft: 3, registrationOpen: true, isOwner: true });
  });

  it("wisatawan tidak dapat membuat kegiatan (403); anonim 401", async () => {
    const agent = await loginAs(app, traveler.email);
    expect((await agent.post("/api/events").send(payload())).status).toBe(403);
    expect((await request(app).post("/api/events").send(payload())).status).toBe(401);
  });

  it("validasi: waktu selesai sebelum mulai & waktu lampau ditolak", async () => {
    const agent = await loginAs(app, contributor.email);
    const bad = await agent.post("/api/events").send({ ...payload(), endAt: future(4) });
    expect(bad.status).toBe(400);
    expect(bad.body.error.details.fields.endAt).toBeTruthy();
    const past = await agent.post("/api/events").send({ ...payload(), startAt: future(-2), endAt: future(-1) });
    expect(past.status).toBe(400);
  });

  it("hanya pemilik yang dapat mengubah kegiatan", async () => {
    const e = await createEvent(contributor.id, destId);
    const otherAgent = await loginAs(app, other.email);
    expect((await otherAgent.patch(`/api/events/${e.id}`).send({ title: "Diambil alih orang lain" })).status).toBe(403);
    const owner = await loginAs(app, contributor.email);
    const ok = await owner.patch(`/api/events/${e.id}`).send({ title: "Judul Baru Kegiatan" });
    expect(ok.status).toBe(200);
    expect(ok.body.title).toBe("Judul Baru Kegiatan");
  });

  it("wisatawan mendaftar -> tersimpan; duplikat ditolak (409)", async () => {
    const e = await createEvent(contributor.id, destId);
    const agent = await loginAs(app, traveler.email);
    const res = await agent.post(`/api/events/${e.id}/register`).send(validRegistration);
    expect(res.status).toBe(201);
    expect(await db.eventRegistration.count({ where: { eventId: e.id } })).toBe(1);
    const dup = await agent.post(`/api/events/${e.id}/register`).send(validRegistration);
    expect(dup.status).toBe(409);
    const detail = await agent.get(`/api/events/${e.id}`);
    expect(detail.body.myRegistration).toBeTruthy();
    expect(detail.body.registeredCount).toBe(1);
  });

  it("pendaftaran memerlukan login dan input valid", async () => {
    const e = await createEvent(contributor.id, destId);
    expect((await request(app).post(`/api/events/${e.id}/register`).send(validRegistration)).status).toBe(401);
    const agent = await loginAs(app, traveler.email);
    const bad = await agent.post(`/api/events/${e.id}/register`).send({ ...validRegistration, phone: "123", agree: false });
    expect(bad.status).toBe(400);
    expect(Object.keys(bad.body.error.details.fields)).toEqual(expect.arrayContaining(["phone", "agree"]));
  });

  it("kuota penuh ditolak; kuota dihitung dari jumlah peserta", async () => {
    const e = await createEvent(contributor.id, destId, { capacity: 2 });
    const a = await loginAs(app, (await createUser()).email);
    expect((await a.post(`/api/events/${e.id}/register`).send({ ...validRegistration, participants: 2 })).status).toBe(201);
    const b = await loginAs(app, (await createUser()).email);
    const full = await b.post(`/api/events/${e.id}/register`).send(validRegistration);
    expect(full.status).toBe(409);
    expect(full.body.error.message).toMatch(/penuh/);
  });

  it("pendaftaran bersamaan tidak melampaui kuota", async () => {
    const e = await createEvent(contributor.id, destId, { capacity: 1 });
    const agents = await Promise.all([1, 2, 3].map(async () => loginAs(app, (await createUser()).email)));
    const results = await Promise.all(agents.map((ag) => ag.post(`/api/events/${e.id}/register`).send(validRegistration)));
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(await db.eventRegistration.count({ where: { eventId: e.id, status: "CONFIRMED" } })).toBe(1);
  });

  it("kegiatan dibatalkan/draf tidak dapat didaftari; draf tersembunyi dari publik", async () => {
    const cancelled = await createEvent(contributor.id, destId, { status: "CANCELLED" });
    const draft = await createEvent(contributor.id, destId, { status: "DRAFT" });
    const agent = await loginAs(app, traveler.email);
    expect((await agent.post(`/api/events/${cancelled.id}/register`).send(validRegistration)).status).toBe(409);
    expect((await agent.post(`/api/events/${draft.id}/register`).send(validRegistration)).status).toBe(404);
    expect((await request(app).get(`/api/events/${draft.id}`)).status).toBe(404);
    const list = await request(app).get("/api/events");
    expect(list.body.items.find((i: { id: string }) => i.id === draft.id)).toBeUndefined();
  });

  it("data kontak peserta hanya untuk penyelenggara; tidak muncul di endpoint publik", async () => {
    const e = await createEvent(contributor.id, destId);
    const t = await loginAs(app, traveler.email);
    await t.post(`/api/events/${e.id}/register`).send(validRegistration);

    expect((await t.get(`/api/events/${e.id}/registrations`)).status).toBe(403);
    const otherAgent = await loginAs(app, other.email);
    expect((await otherAgent.get(`/api/events/${e.id}/registrations`)).status).toBe(403);

    const owner = await loginAs(app, contributor.email);
    const regs = await owner.get(`/api/events/${e.id}/registrations`);
    expect(regs.status).toBe(200);
    expect(regs.body.items[0]).toMatchObject({ phone: "081234567890", email: "peserta@test.local" });

    const pub = JSON.stringify((await request(app).get(`/api/events/${e.id}`)).body);
    expect(pub).not.toContain("081234567890");
    const ext = JSON.stringify((await request(app).get("/api/public/v1/activities")).body);
    expect(ext).not.toContain("081234567890");
    expect(ext).not.toContain("peserta@test.local");
  });

  it("peserta dapat membatalkan lalu mendaftar ulang", async () => {
    const e = await createEvent(contributor.id, destId);
    const agent = await loginAs(app, (await createUser()).email);
    await agent.post(`/api/events/${e.id}/register`).send(validRegistration);
    expect((await agent.delete(`/api/events/${e.id}/register`)).status).toBe(204);
    expect((await agent.post(`/api/events/${e.id}/register`).send(validRegistration)).status).toBe(201);
    const mine = await agent.get("/api/events/registrations/mine");
    expect(mine.body.items).toHaveLength(1);
  });

  it("kontrak publik v1 mengembalikan ringkasan berversi", async () => {
    const res = await request(app).get("/api/public/v1/activities?limit=5");
    expect(res.status).toBe(200);
    expect(res.body.version).toBe("1");
    expect(res.body.items[0]).toHaveProperty("detailUrl");
    expect(res.body.items.length).toBeLessThanOrEqual(5);
  });
});
