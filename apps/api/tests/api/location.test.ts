import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { buildTestApp, createDestination, db, json, resetDb } from "../helpers.js";

const { app, fake } = buildTestApp();

const overpassOk = {
  elements: [
    { type: "node", id: 11, lat: -7.35, lon: 107.98, tags: { highway: "bus_stop", name: "Halte Salawu" } },
    { type: "node", id: 12, lat: -7.2, lon: 107.9, tags: { railway: "station", name: "Stasiun Uji" } },
  ],
};

describe("Location & Transit Access", () => {
  let slug: string;
  beforeAll(async () => {
    await resetDb();
    slug = (await createDestination({ slug: "lokasi-uji" })).slug;
  });

  it("akses destinasi: data Overpass dinormalisasi & disimpan", async () => {
    fake.set(async () => json(overpassOk));
    const res = await request(app).get(`/api/destinations/${slug}/access`);
    expect(res.status).toBe(200);
    expect(res.body.transit.status).toBe("ok");
    expect(res.body.transit.source).toBe("live");
    expect(res.body.transit.points[0]).toMatchObject({ id: "node/11", kind: "BUS_STOP", name: "Halte Salawu" });
    expect(res.body.supportedRouteModes.map((m: { mode: string }) => m.mode)).toContain("driving");
    expect(res.body.attribution).toContain("OpenStreetMap");
    expect(await db.transitPoint.count()).toBe(2);
    // permintaan dikirim sebagai POST dengan kueri Overpass QL
    expect(fake.calls[0]!.init?.method).toBe("POST");
  });

  it("panggilan berikutnya memakai cache (tanpa jaringan)", async () => {
    fake.set(async () => {
      throw new Error("tidak boleh dipanggil");
    });
    const res = await request(app).get(`/api/destinations/${slug}/access`);
    expect(res.body.transit.source).toBe("cache");
    expect(fake.calls).toHaveLength(0);
  });

  it("Overpass rate-limit -> fallback ke data tersimpan", async () => {
    const { app: fresh, fake: f2 } = buildTestApp(); // cache memori baru
    f2.set(async () => new Response("{}", { status: 429 }));
    const res = await request(fresh).get(`/api/destinations/${slug}/access`);
    expect(res.status).toBe(200);
    expect(res.body.transit.source).toBe("stored");
    expect(res.body.transit.points).toHaveLength(2);
    expect(res.body.transit.message).toBeTruthy();
  });

  it("Overpass timeout tanpa data tersimpan -> status unavailable, aplikasi tidak crash", async () => {
    const d = await createDestination({ slug: "tanpa-data" });
    const { app: fresh, fake: f2 } = buildTestApp();
    f2.set(() => new Promise((_r, rej) => setTimeout(() => rej(Object.assign(new Error("t"), { name: "TimeoutError" })), 5)));
    const res = await request(fresh).get(`/api/destinations/${d.slug}/access`);
    expect(res.status).toBe(200);
    expect(res.body.transit.status).toBe("unavailable");
    expect(res.body.transit.points).toEqual([]);
  });

  it("tidak ada titik transit -> status empty dengan pesan", async () => {
    fake.set(async () => json({ elements: [] }));
    const res = await request(app).get("/api/locations/nearby-transit?lat=-8.1&lon=120.1&radius=3000");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("empty");
    expect(res.body.message).toMatch(/Tidak ada titik transit/);
  });

  it("koordinat tidak valid ditolak (400)", async () => {
    expect((await request(app).get("/api/locations/nearby-transit?lat=200&lon=0")).status).toBe(400);
    expect((await request(app).get("/api/routes?fromLat=0&fromLon=0&toLat=95&toLon=0")).status).toBe(400);
  });

  it("rute OSRM dinormalisasi", async () => {
    fake.set(async () =>
      json({
        code: "Ok",
        routes: [{ distance: 5000, duration: 600, geometry: { type: "LineString", coordinates: [[107.98, -7.35], [107.99, -7.36]] } }],
        waypoints: [{ distance: 3, location: [107.98, -7.35] }, { distance: 4, location: [107.99, -7.36] }],
      }),
    );
    const res = await request(app).get("/api/routes?fromLat=-7.35&fromLon=107.98&toLat=-7.36&toLon=107.99&mode=driving");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ available: true, distanceMeters: 5000, durationSeconds: 600, mode: "driving" });
    expect(fake.calls[0]!.url).toContain("/107.98,-7.35;107.99,-7.36?");
  });

  it("rute tidak dapat dihitung -> available=false (tidak dikarang)", async () => {
    fake.set(async () => json({ code: "NoRoute", message: "Impossible route" }, 400));
    const res = await request(app).get("/api/routes?fromLat=-8&fromLon=115&toLat=-8.5&toLon=116.5&mode=driving");
    expect(res.status).toBe(200);
    expect(res.body.available).toBe(false);
    expect(res.body.reason).toBeTruthy();
  });

  it("penyedia rute gagal -> 502 UPSTREAM_UNAVAILABLE", async () => {
    fake.set(async () => new Response("err", { status: 500 }));
    const res = await request(app).get("/api/routes?fromLat=-7.1&fromLon=107.1&toLat=-7.2&toLon=107.2&mode=driving");
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe("UPSTREAM_UNAVAILABLE");
  });

  it("mode tidak dikenal ditolak; daftar mode didukung tersedia", async () => {
    expect((await request(app).get("/api/routes?fromLat=0&fromLon=0&toLat=1&toLon=1&mode=helicopter")).status).toBe(400);
    const modes = await request(app).get("/api/routes/modes");
    expect(modes.body.items.length).toBeGreaterThan(0);
  });
});
