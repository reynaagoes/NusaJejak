import { z } from "zod";
import { ROUTE_MODE_LABEL, type RouteMode } from "@nusajejak/shared";
import { IntegrationError } from "../lib/errors.js";
import { isValidCoordinate } from "../lib/geo.js";
import type { HttpClient } from "../lib/http.js";

const rawResponse = z.object({
  code: z.string(),
  message: z.string().optional(),
  routes: z
    .array(
      z.object({
        distance: z.number(),
        duration: z.number(),
        geometry: z.object({
          type: z.literal("LineString"),
          coordinates: z.array(z.tuple([z.number(), z.number()])),
        }),
      }),
    )
    .optional(),
  waypoints: z.array(z.object({ distance: z.number().optional(), location: z.tuple([z.number(), z.number()]) })).optional(),
});

export type RouteResult =
  | {
      available: true;
      mode: RouteMode;
      modeLabel: string;
      provider: string;
      distanceMeters: number;
      durationSeconds: number;
      geometry: { type: "LineString"; coordinates: [number, number][] };
    }
  | { available: false; mode: RouteMode; reason: string };

/** Jika titik asal/tujuan "menempel" ke jalan lebih jauh dari ini, rute dianggap tidak representatif. */
export const MAX_SNAP_METERS = 2_000;

/**
 * Menerjemahkan respons OSRM menjadi RouteEstimate domain.
 * Rute yang tidak dapat dihitung dikembalikan sebagai "unavailable" — tidak pernah dikarang.
 */
export function translateOsrm(raw: unknown, mode: RouteMode, provider: string): RouteResult {
  const parsed = rawResponse.safeParse(raw);
  if (!parsed.success) throw new IntegrationError("osrm", "invalid_response", "Struktur respons OSRM tidak dikenal");
  const r = parsed.data;
  if (r.code !== "Ok" || !r.routes?.length) {
    const reason =
      r.code === "NoRoute"
        ? "Tidak ditemukan rute darat antara kedua titik."
        : r.code === "NoSegment"
          ? "Salah satu titik tidak berada dekat jaringan jalan yang dikenal."
          : "Rute tidak dapat dihitung oleh penyedia.";
    return { available: false, mode, reason };
  }
  const tooFar = (r.waypoints ?? []).some((w) => (w.distance ?? 0) > MAX_SNAP_METERS);
  if (tooFar) {
    return {
      available: false,
      mode,
      reason: `Titik asal/tujuan berjarak lebih dari ${MAX_SNAP_METERS / 1000} km dari jalan terdekat; estimasi tidak akurat.`,
    };
  }
  const route = r.routes[0]!;
  return {
    available: true,
    mode,
    modeLabel: ROUTE_MODE_LABEL[mode],
    provider,
    distanceMeters: Math.round(route.distance),
    durationSeconds: Math.round(route.duration),
    geometry: { type: "LineString", coordinates: route.geometry.coordinates },
  };
}

export interface OsrmEndpoints {
  driving?: string;
  foot?: string;
}

export class OsrmAdapter {
  readonly provider = "osrm";
  constructor(
    private http: HttpClient,
    private endpoints: OsrmEndpoints,
  ) {}

  /** Hanya mode yang punya endpoint terkonfigurasi yang dianggap didukung. */
  supportedModes(): RouteMode[] {
    return (Object.keys(this.endpoints) as RouteMode[]).filter((m) => !!this.endpoints[m]);
  }

  providerName(mode: RouteMode): string {
    const url = this.endpoints[mode];
    if (!url) return "unknown";
    return new URL(url).host;
  }

  async route(
    from: { lat: number; lon: number },
    to: { lat: number; lon: number },
    mode: RouteMode,
  ): Promise<RouteResult> {
    const base = this.endpoints[mode];
    if (!base) {
      return { available: false, mode, reason: `Mode "${ROUTE_MODE_LABEL[mode]}" tidak didukung penyedia rute yang dikonfigurasi.` };
    }
    if (!isValidCoordinate(from.lat, from.lon) || !isValidCoordinate(to.lat, to.lon)) {
      return { available: false, mode, reason: "Koordinat tidak valid." };
    }
    const coords = `${from.lon},${from.lat};${to.lon},${to.lat}`;
    const url = `${base.replace(/\/$/, "")}/${coords}?overview=full&geometries=geojson&alternatives=false&steps=false`;
    const { body } = await this.http.json({
      provider: this.provider,
      operation: `route_${mode}`,
      url,
      retries: 1,
      acceptStatuses: [400],
    });
    return translateOsrm(body, mode, this.providerName(mode));
  }
}
