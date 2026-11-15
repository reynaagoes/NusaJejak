import { z } from "zod";
import type { TransitKind } from "@nusajejak/shared";
import { IntegrationError } from "../lib/errors.js";
import { haversineMeters, isValidCoordinate } from "../lib/geo.js";
import type { HttpClient } from "../lib/http.js";
import type { Throttle } from "../lib/cache.js";

/* ---------- Model mentah penyedia (divalidasi, tidak bocor ke domain) ---------- */
const rawElement = z.object({
  type: z.enum(["node", "way", "relation"]),
  id: z.number(),
  lat: z.number().optional(),
  lon: z.number().optional(),
  center: z.object({ lat: z.number(), lon: z.number() }).optional(),
  tags: z.record(z.string()).optional(),
});
const rawResponse = z.object({ elements: z.array(rawElement) });
type RawElement = z.infer<typeof rawElement>;

/* ---------- Model domain hasil terjemahan (Anti-Corruption Layer) ---------- */
export interface NormalizedTransitPoint {
  osmRef: string; // mis. "node/123"
  name: string | null;
  kind: TransitKind;
  latitude: number;
  longitude: number;
  distanceMeters: number;
}

export const AIRPORT_RADIUS_M = 40_000;
export const MAX_POINTS = 25;

export function buildTransitQuery(lat: number, lon: number, radius: number): string {
  const a = `${lat},${lon}`;
  const airport = Math.max(radius, AIRPORT_RADIUS_M);
  return `[out:json][timeout:25];
(
  node(around:${radius},${a})[highway=bus_stop];
  nwr(around:${radius},${a})[amenity=bus_station];
  nwr(around:${radius},${a})[public_transport=station];
  nwr(around:${radius},${a})[railway~"^(station|halt)$"];
  nwr(around:${radius},${a})[amenity=ferry_terminal];
  nwr(around:${airport},${a})[aeroway=aerodrome][iata];
);
out center 120;`;
}

export function classify(tags: Record<string, string> = {}): TransitKind {
  if (tags.aeroway === "aerodrome") return "AIRPORT";
  if (tags.amenity === "ferry_terminal" || tags.ferry === "yes") return "FERRY_TERMINAL";
  if (tags.railway === "station" || tags.railway === "halt" || tags.train === "yes") return "TRAIN_STATION";
  if (tags.amenity === "bus_station") return "BUS_STATION";
  if (tags.highway === "bus_stop" || tags.bus === "yes") return "BUS_STOP";
  return "OTHER";
}

/** Menerjemahkan respons mentah Overpass menjadi titik transit ter-normalisasi. */
export function translateOverpass(raw: unknown, origin: { lat: number; lon: number }): NormalizedTransitPoint[] {
  const parsed = rawResponse.safeParse(raw);
  if (!parsed.success) {
    throw new IntegrationError("overpass", "invalid_response", "Struktur respons Overpass tidak dikenal");
  }
  const seen = new Set<string>();
  const out: NormalizedTransitPoint[] = [];
  for (const el of parsed.data.elements) {
    const pos = position(el);
    if (!pos) continue;
    const osmRef = `${el.type}/${el.id}`;
    if (seen.has(osmRef)) continue;
    seen.add(osmRef);
    const tags = el.tags ?? {};
    const name = tags["name:id"] ?? tags.name ?? tags.official_name ?? null;
    out.push({
      osmRef,
      name,
      kind: classify(tags),
      latitude: pos.lat,
      longitude: pos.lon,
      distanceMeters: Math.round(haversineMeters(origin.lat, origin.lon, pos.lat, pos.lon)),
    });
  }
  // halte tanpa nama di kota padat kurang berguna -> utamakan yang bernama & paling dekat
  out.sort((a, b) => Number(!a.name) - Number(!b.name) || a.distanceMeters - b.distanceMeters);
  return diversify(out).slice(0, MAX_POINTS);
}

function position(el: RawElement) {
  if (el.lat !== undefined && el.lon !== undefined) return { lat: el.lat, lon: el.lon };
  if (el.center) return el.center;
  return null;
}

/** Pastikan tiap jenis transit terwakili, lalu urutkan berdasarkan jarak. */
function diversify(points: NormalizedTransitPoint[]): NormalizedTransitPoint[] {
  const perKindCap = 8;
  const counts = new Map<TransitKind, number>();
  const picked = points.filter((p) => {
    const n = counts.get(p.kind) ?? 0;
    counts.set(p.kind, n + 1);
    return n < perKindCap;
  });
  return picked.sort((a, b) => a.distanceMeters - b.distanceMeters);
}

export class OverpassAdapter {
  readonly provider = "overpass";
  constructor(
    private http: HttpClient,
    private url: string,
    private throttle: Throttle,
  ) {}

  async findTransitNear(lat: number, lon: number, radius: number): Promise<NormalizedTransitPoint[]> {
    if (!isValidCoordinate(lat, lon)) throw new IntegrationError(this.provider, "invalid_response", "Koordinat tidak valid");
    const query = buildTransitQuery(lat, lon, radius);
    const { body } = await this.throttle.run(() =>
      this.http.json({
        provider: this.provider,
        operation: "transit_near",
        url: this.url,
        retries: 1,
        init: {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `data=${encodeURIComponent(query)}`,
        },
      }),
    );
    return translateOverpass(body, { lat, lon });
  }
}
