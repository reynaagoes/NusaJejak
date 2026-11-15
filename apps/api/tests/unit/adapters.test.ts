import { describe, expect, it } from "vitest";
import { buildTransitQuery, classify, translateOverpass } from "../../src/integrations/overpass.js";
import { MAX_SNAP_METERS, OsrmAdapter, translateOsrm } from "../../src/integrations/osrm.js";
import { titleMatches, translateSummary } from "../../src/integrations/wikipedia.js";
import { IntegrationError } from "../../src/lib/errors.js";
import { HttpClient } from "../../src/lib/http.js";
import { haversineMeters } from "../../src/lib/geo.js";

describe("Overpass ACL", () => {
  const origin = { lat: -7.36, lon: 107.99 };

  it("mengklasifikasikan tag OSM ke jenis transit domain", () => {
    expect(classify({ highway: "bus_stop" })).toBe("BUS_STOP");
    expect(classify({ amenity: "bus_station" })).toBe("BUS_STATION");
    expect(classify({ railway: "halt" })).toBe("TRAIN_STATION");
    expect(classify({ amenity: "ferry_terminal" })).toBe("FERRY_TERMINAL");
    expect(classify({ aeroway: "aerodrome", iata: "BDO" })).toBe("AIRPORT");
    expect(classify({})).toBe("OTHER");
  });

  it("menormalisasi node & way (center), menghitung jarak, dedup, dan mengurutkan", () => {
    const raw = {
      elements: [
        { type: "node", id: 1, lat: -7.37, lon: 107.99, tags: { highway: "bus_stop", name: "Halte A" } },
        { type: "way", id: 2, center: { lat: -7.361, lon: 107.991 }, tags: { amenity: "bus_station", name: "Terminal B" } },
        { type: "node", id: 1, lat: -7.37, lon: 107.99, tags: { highway: "bus_stop", name: "Halte A" } },
        { type: "relation", id: 3, tags: { railway: "station" } }, // tanpa posisi -> dibuang
      ],
    };
    const out = translateOverpass(raw, origin);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ osmRef: "way/2", kind: "BUS_STATION", name: "Terminal B" });
    expect(out[1]!.osmRef).toBe("node/1");
    expect(out[0]!.distanceMeters).toBeLessThan(out[1]!.distanceMeters);
  });

  it("menolak respons dengan struktur tak dikenal", () => {
    expect(() => translateOverpass({ foo: 1 }, origin)).toThrow(IntegrationError);
  });

  it("membangun kueri dengan radius dan radius bandara minimum", () => {
    const q = buildTransitQuery(-7.36, 107.99, 5000);
    expect(q).toContain("around:5000,-7.36,107.99");
    expect(q).toContain("around:40000,-7.36,107.99");
  });
});

describe("OSRM ACL", () => {
  const ok = {
    code: "Ok",
    routes: [{ distance: 12345.6, duration: 1800.4, geometry: { type: "LineString", coordinates: [[107.9, -7.3], [107.99, -7.36]] } }],
    waypoints: [{ distance: 10, location: [107.9, -7.3] }, { distance: 50, location: [107.99, -7.36] }],
  };

  it("menerjemahkan rute sukses ke format standar", () => {
    const r = translateOsrm(ok, "driving", "router.project-osrm.org");
    expect(r).toEqual({
      available: true,
      mode: "driving",
      modeLabel: "Kendaraan bermotor (mobil)",
      provider: "router.project-osrm.org",
      distanceMeters: 12346,
      durationSeconds: 1800,
      geometry: { type: "LineString", coordinates: [[107.9, -7.3], [107.99, -7.36]] },
    });
  });

  it("NoRoute menghasilkan status tidak tersedia (tidak mengarang)", () => {
    const r = translateOsrm({ code: "NoRoute", routes: [] }, "driving", "x");
    expect(r.available).toBe(false);
  });

  it("titik yang terlalu jauh dari jalan dianggap tidak tersedia", () => {
    const far = { ...ok, waypoints: [{ distance: MAX_SNAP_METERS + 1, location: [0, 0] }, { distance: 1, location: [0, 0] }] };
    expect(translateOsrm(far, "foot", "x").available).toBe(false);
  });

  it("mode tanpa endpoint terkonfigurasi tidak didukung", async () => {
    const http = new HttpClient({ userAgent: "t", timeoutMs: 100, fetchImpl: async () => { throw new Error("tidak boleh dipanggil"); } });
    const a = new OsrmAdapter(http, { driving: "https://router.example/route/v1/driving" });
    expect(a.supportedModes()).toEqual(["driving"]);
    const r = await a.route({ lat: 0, lon: 0 }, { lat: 1, lon: 1 }, "foot");
    expect(r.available).toBe(false);
  });
});

describe("Wikipedia ACL", () => {
  it("menormalisasi ringkasan artikel", () => {
    const a = translateSummary(
      {
        type: "standard",
        title: "Kampung Naga",
        extract: "Kampung Naga adalah ...",
        lang: "id",
        thumbnail: { source: "https://upload.wikimedia.org/x.jpg" },
        content_urls: { desktop: { page: "https://id.wikipedia.org/wiki/Kampung_Naga" } },
      },
      "id",
    );
    expect(a).toMatchObject({ title: "Kampung Naga", lang: "id", url: "https://id.wikipedia.org/wiki/Kampung_Naga" });
    expect(a!.license).toContain("CC BY-SA");
  });

  it("halaman disambiguasi diabaikan", () => {
    expect(
      translateSummary({ type: "disambiguation", title: "X", extract: "x", content_urls: { desktop: { page: "u" } } }, "id"),
    ).toBeNull();
  });

  it("hasil pencarian hanya diterima jika judulnya relevan", () => {
    expect(titleMatches("Desa Adat Penglipuran", "Penglipuran")).toBe(true);
    expect(titleMatches("Desa Adat Penglipuran", "Bangli")).toBe(false);
  });
});

describe("HttpClient", () => {
  const make = (fetchImpl: (u: string) => Promise<Response>, timeoutMs = 200) =>
    new HttpClient({ userAgent: "t", timeoutMs, fetchImpl, retryBaseMs: 1 });

  it("429 dipetakan ke rate_limited tanpa retry", async () => {
    let n = 0;
    const c = make(async () => {
      n++;
      return new Response("{}", { status: 429 });
    });
    await expect(c.json({ provider: "p", operation: "o", url: "u" })).rejects.toMatchObject({ kind: "rate_limited" });
    expect(n).toBe(1);
  });

  it("5xx dicoba ulang lalu berhasil", async () => {
    let n = 0;
    const c = make(async () => (++n === 1 ? new Response("x", { status: 503 }) : new Response('{"ok":1}', { status: 200 })));
    await expect(c.json({ provider: "p", operation: "o", url: "u" })).resolves.toEqual({ status: 200, body: { ok: 1 } });
    expect(n).toBe(2);
  });

  it("timeout menghasilkan IntegrationError kind=timeout", async () => {
    const c = make(
      (_u) =>
        new Promise((_res, rej) => {
          setTimeout(() => rej(Object.assign(new Error("t"), { name: "TimeoutError" })), 20);
        }),
      10,
    );
    await expect(c.json({ provider: "p", operation: "o", url: "u", retries: 0 })).rejects.toMatchObject({ kind: "timeout" });
  });

  it("mode offline tidak melakukan panggilan jaringan", async () => {
    const c = new HttpClient({ userAgent: "t", timeoutMs: 10, offline: true, fetchImpl: async () => { throw new Error("no"); } });
    await expect(c.json({ provider: "p", operation: "o", url: "u" })).rejects.toMatchObject({ kind: "offline" });
  });

  it("respons non-JSON ditandai invalid_response", async () => {
    const c = make(async () => new Response("<html>", { status: 200 }));
    await expect(c.json({ provider: "p", operation: "o", url: "u" })).rejects.toMatchObject({ kind: "invalid_response" });
  });
});

describe("geo", () => {
  it("haversine ~111 km per derajat lintang", () => {
    expect(Math.round(haversineMeters(0, 0, 1, 0) / 1000)).toBe(111);
  });
});
