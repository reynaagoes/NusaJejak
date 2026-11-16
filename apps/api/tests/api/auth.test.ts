import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { buildTestApp, createUser, loginAs, resetDb, PASSWORD } from "../helpers.js";

const { app } = buildTestApp();

describe("Autentikasi", () => {
  beforeAll(resetDb);

  it("registrasi berhasil, mengatur cookie httpOnly, tidak membocorkan hash", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Sari", email: "Sari@Test.Local", password: "Rahasia123" });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: "sari@test.local", role: "TRAVELER" });
    expect(res.body.user.passwordHash).toBeUndefined();
    const cookie = String(res.headers["set-cookie"]);
    expect(cookie).toContain("nj_session=");
    expect(cookie).toContain("HttpOnly");
  });

  it("registrasi tidak dapat memilih peran ADMIN", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Jahat", email: "jahat@test.local", password: "Rahasia123", role: "ADMIN" });
    expect(res.status).toBe(400);
  });

  it("email duplikat ditolak (409)", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Sari", email: "sari@test.local", password: "Rahasia123" });
    expect(res.status).toBe(409);
  });

  it("kata sandi lemah ditolak dengan detail field", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "A B", email: "x@test.local", password: "pendek" });
    expect(res.status).toBe(400);
    expect(res.body.error.details.fields.password).toBeTruthy();
  });

  it("login valid berhasil dan /me mengembalikan pengguna", async () => {
    const u = await createUser();
    const agent = await loginAs(app, u.email);
    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.user.id).toBe(u.id);
  });

  it("kredensial salah ditolak (401) dengan pesan generik", async () => {
    const u = await createUser();
    const wrong = await request(app).post("/api/auth/login").send({ email: u.email, password: "SalahSekali1" });
    const unknown = await request(app).post("/api/auth/login").send({ email: "tidakada@test.local", password: PASSWORD });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it("endpoint terlindungi memerlukan sesi", async () => {
    for (const path of ["/api/auth/me", "/api/favorites", "/api/profile", "/api/contributions/mine", "/api/events/mine", "/api/admin/contributions"]) {
      const res = await request(app).get(path);
      expect(res.status, path).toBe(401);
    }
  });

  it("token palsu diperlakukan sebagai anonim", async () => {
    const res = await request(app).get("/api/auth/me").set("Cookie", "nj_session=bukan.token.valid");
    expect(res.status).toBe(401);
  });

  it("rate limit: login dibatasi, tetapi /me tidak (regresi penguncian pengguna)", async () => {
    const limited = buildTestApp().container;
    const { createApp } = await import("../../src/app.js");
    const app2 = createApp(limited, { rateLimit: true });
    for (let i = 0; i < 40; i++) await request(app2).get("/api/auth/me");
    expect((await request(app2).get("/api/auth/me")).status).toBe(401); // bukan 429
    let last = 0;
    for (let i = 0; i < 31; i++) last = (await request(app2).post("/api/auth/login").send({ email: "x@test.local", password: "salah" })).status;
    expect(last).toBe(429);
  });

  it("logout menghapus cookie sesi", async () => {
    const u = await createUser();
    const agent = await loginAs(app, u.email);
    const out = await agent.post("/api/auth/logout");
    expect(out.status).toBe(204);
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });
});
