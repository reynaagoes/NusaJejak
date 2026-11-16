import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { buildTestApp, createDestination, createUser, db, json, loginAs, resetDb } from "../helpers.js";

const { app, fake } = buildTestApp();

describe("Destinasi", () => {
  beforeAll(async () => {
    await resetDb();
    await createDestination({ name: "Kampung Naga", slug: "kampung-naga", province: "Jawa Barat", category: "KAMPUNG_ADAT" });
    await createDestination({ name: "Pulau Penyengat", slug: "pulau-penyengat", province: "Kepulauan Riau", category: "SITUS_SEJARAH" });
    await createDestination({ name: "Desa Tenganan", slug: "tenganan", province: "Bali", category: "KERAJINAN" });
    await createDestination({ name: "Destinasi Tersembunyi", slug: "draf", isPublished: false });
  });

  it("daftar hanya menampilkan destinasi terbit + paginasi", async () => {
    const res = await request(app).get("/api/destinations?pageSize=2");
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.items).toHaveLength(2);
    expect(res.body.totalPages).toBe(2);
  });

  it("pencarian nama (case-insensitive)", async () => {
    const res = await request(app).get("/api/destinations?q=naga");
    expect(res.body.items.map((d: { slug: string }) => d.slug)).toEqual(["kampung-naga"]);
  });

  it("filter kategori dan provinsi", async () => {
    const cat = await request(app).get("/api/destinations?category=SITUS_SEJARAH");
    expect(cat.body.items).toHaveLength(1);
    expect(cat.body.items[0].slug).toBe("pulau-penyengat");
    const prov = await request(app).get("/api/destinations?province=bali");
    expect(prov.body.items[0].slug).toBe("tenganan");
  });

  it("filter kelompok pulau (region) memetakan provinsi; region tak dikenal 400", async () => {
    const jawa = await request(app).get("/api/destinations?region=jawa");
    expect(jawa.body.items.map((d: { slug: string }) => d.slug)).toEqual(["kampung-naga"]);
    expect(jawa.body.items[0]).toHaveProperty("latitude");
    const bnt = await request(app).get("/api/destinations?region=bali-nusa-tenggara");
    expect(bnt.body.total).toBe(1);
    expect((await request(app).get("/api/destinations?region=papua")).body.total).toBe(0);
    expect((await request(app).get("/api/destinations?region=atlantis")).status).toBe(400);
  });

  it("sorotan cerita hanya menampilkan cerita terbit & tidak tersembunyi", async () => {
    const d = await createDestination({ slug: "dest-cerita" });
    await db.culturalStory.create({ data: { destinationId: d.id, title: "Tampil", body: "Isi", source: "Sumber" } });
    await db.culturalStory.create({ data: { destinationId: d.id, title: "Tersembunyi", body: "Isi", source: "Sumber", isHidden: true } });
    const res = await request(app).get("/api/stories?limit=10");
    expect(res.status).toBe(200);
    expect(res.body.items.map((s: { title: string }) => s.title)).toEqual(["Tampil"]);
    expect(res.body.items[0].destination.slug).toBe("dest-cerita");
  });

  it("kategori tidak valid ditolak (400)", async () => {
    expect((await request(app).get("/api/destinations?category=NGAWUR")).status).toBe(400);
  });

  it("facets menghitung provinsi dan kategori", async () => {
    const res = await request(app).get("/api/destinations/facets");
    expect(res.body.provinces).toHaveLength(3);
  });

  it("detail via slug, ID tidak valid 404, draf 404 untuk publik", async () => {
    const ok = await request(app).get("/api/destinations/kampung-naga");
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ name: "Kampung Naga", etiquette: ["Hormati warga"] });
    expect(ok.body.isFavorite).toBeUndefined();
    expect((await request(app).get("/api/destinations/tidak-ada")).status).toBe(404);
    expect((await request(app).get("/api/destinations/draf")).status).toBe(404);
  });

  it("detail untuk pengguna masuk menyertakan status favorit", async () => {
    const u = await createUser();
    const agent = await loginAs(app, u.email);
    const res = await agent.get("/api/destinations/kampung-naga");
    expect(res.body.isFavorite).toBe(false);
  });

  it("referensi Wikipedia: dinormalisasi, disimpan dengan atribusi", async () => {
    fake.set(async (url) => {
      if (url.includes("/page/summary/")) {
        return json({
          type: "standard",
          title: "Kampung Naga",
          extract: "Kampung Naga adalah sebuah perkampungan adat.",
          lang: "id",
          content_urls: { desktop: { page: "https://id.wikipedia.org/wiki/Kampung_Naga" } },
        });
      }
      return json({ query: { search: [{ title: "Kampung Naga" }] } });
    });
    const res = await request(app).get("/api/destinations/kampung-naga/reference");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "ok", title: "Kampung Naga", lang: "id" });
    expect(res.body.license).toContain("CC BY-SA");

    // panggilan kedua dilayani dari basis data (tanpa jaringan)
    fake.set(async () => {
      throw new Error("tidak boleh dipanggil");
    });
    const again = await request(app).get("/api/destinations/kampung-naga/reference");
    expect(again.body.title).toBe("Kampung Naga");
    expect(fake.calls).toHaveLength(0);
  });

  it("referensi Wikipedia: penyedia gagal -> status unavailable, bukan 500", async () => {
    fake.set(async () => new Response("down", { status: 503 }));
    const res = await request(app).get("/api/destinations/pulau-penyengat/reference");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("unavailable");
  });

  it("referensi Wikipedia: artikel tidak ditemukan", async () => {
    fake.set(async (url) => (url.includes("/page/summary/") ? json({}, 404) : json({ query: { search: [] } })));
    const res = await request(app).get("/api/destinations/tenganan/reference");
    expect(res.body.status).toBe("not_found");
  });
});
