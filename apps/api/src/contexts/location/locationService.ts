/**
 * Bounded Context B — Location & Transit Access.
 * Menyediakan informasi lokasi, titik transit terdekat, dan estimasi rute dalam bentuk
 * standar (Published Language) kepada konteks lain. Seluruh akses ke penyedia eksternal
 * melewati adaptor (Anti-Corruption Layer) di /integrations.
 */
import { ROUTE_MODE_LABEL, type DestinationAccessDTO, type RouteMode, type TransitPointDTO } from "@nusajejak/shared";
import type { CacheStore } from "../../lib/cache.js";
import { SingleFlight } from "../../lib/cache.js";
import { IntegrationError } from "../../lib/errors.js";
import { coordKey } from "../../lib/geo.js";
import { logger } from "../../lib/logger.js";
import type { Db } from "../../lib/prisma.js";
import type { NormalizedTransitPoint, OverpassAdapter } from "../../integrations/overpass.js";
import type { OsrmAdapter, RouteResult } from "../../integrations/osrm.js";

/** Value object referensi lokasi yang dikirim konteks konsumen. */
export interface LocationReference {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

export const DEFAULT_TRANSIT_RADIUS = 10_000;
const TRANSIT_TTL_MS = 7 * 24 * 3600_000;
const TRANSIT_EMPTY_TTL_MS = 24 * 3600_000;
const ROUTE_TTL_MS = 24 * 3600_000;

export const OSM_ATTRIBUTION = "Data peta © kontributor OpenStreetMap (ODbL). Rute oleh OSRM.";

type TransitLookup = {
  status: "ok" | "empty" | "unavailable";
  source: "cache" | "live" | "stored";
  fetchedAt: string | null;
  points: NormalizedTransitPoint[];
  message?: string;
};

export class LocationAccessService {
  private flight = new SingleFlight();
  constructor(
    private db: Db,
    private overpass: OverpassAdapter,
    private osrm: OsrmAdapter,
    private cache: CacheStore,
  ) {}

  supportedRouteModes() {
    return this.osrm.supportedModes().map((mode) => ({ mode, label: ROUTE_MODE_LABEL[mode] }));
  }

  /** Titik transit untuk koordinat bebas (tanpa persistensi per destinasi). */
  async nearbyTransit(lat: number, lon: number, radius: number): Promise<TransitLookup> {
    return this.lookupTransit(lat, lon, radius);
  }

  /** Ringkasan akses untuk sebuah destinasi — dikonsumsi oleh Cultural Narrative Context. */
  async getAccess(ref: LocationReference, radius = DEFAULT_TRANSIT_RADIUS): Promise<DestinationAccessDTO> {
    const result = await this.lookupTransit(ref.latitude, ref.longitude, radius, ref.id);
    let points: TransitPointDTO[] = result.points.map((p) => ({ id: p.osmRef, ...pick(p) }));
    let { status, source, fetchedAt, message } = result;

    if (status === "unavailable") {
      // Fallback: data transit yang pernah tersimpan di basis data.
      const stored = await this.db.transitPoint.findMany({
        where: { destinationId: ref.id },
        orderBy: { distanceMeters: "asc" },
        take: 25,
      });
      if (stored.length) {
        points = stored.map((s) => ({
          id: s.osmRef,
          name: s.name,
          kind: s.kind,
          latitude: s.latitude,
          longitude: s.longitude,
          distanceMeters: s.distanceMeters,
        }));
        status = "ok";
        source = "stored";
        fetchedAt = stored[0]!.fetchedAt.toISOString();
        message = "Menampilkan data transit tersimpan karena layanan peta sedang tidak dapat dihubungi.";
      }
    }

    return {
      location: { latitude: ref.latitude, longitude: ref.longitude, name: ref.name },
      transit: { status, source, fetchedAt, radiusMeters: radius, points, message },
      supportedRouteModes: this.supportedRouteModes(),
      attribution: OSM_ATTRIBUTION,
    };
  }

  private async lookupTransit(lat: number, lon: number, radius: number, destinationId?: string): Promise<TransitLookup> {
    const key = `overpass:transit:${coordKey(lat, lon)}:${radius}`;
    const cached = await this.cache.get<{ points: NormalizedTransitPoint[]; fetchedAt: string }>(key);
    if (cached) {
      return {
        status: cached.points.length ? "ok" : "empty",
        source: "cache",
        fetchedAt: cached.fetchedAt,
        points: cached.points,
        message: cached.points.length ? undefined : emptyMessage(radius),
      };
    }
    try {
      const points = await this.flight.do(key, () => this.overpass.findTransitNear(lat, lon, radius));
      const fetchedAt = new Date().toISOString();
      await this.cache.set(key, "overpass", { points, fetchedAt }, points.length ? TRANSIT_TTL_MS : TRANSIT_EMPTY_TTL_MS);
      if (destinationId) await this.persist(destinationId, points);
      return {
        status: points.length ? "ok" : "empty",
        source: "live",
        fetchedAt,
        points,
        message: points.length ? undefined : emptyMessage(radius),
      };
    } catch (e) {
      logger.warn("transit_lookup_failed", { kind: (e as IntegrationError).kind, message: (e as Error).message });
      return {
        status: "unavailable",
        source: "live",
        fetchedAt: null,
        points: [],
        message: unavailableMessage(e),
      };
    }
  }

  private async persist(destinationId: string, points: NormalizedTransitPoint[]) {
    try {
      await this.db.$transaction([
        this.db.transitPoint.deleteMany({ where: { destinationId } }),
        this.db.transitPoint.createMany({
          data: points.map((p) => ({ destinationId, ...p })),
          skipDuplicates: true,
        }),
      ]);
    } catch (e) {
      logger.warn("transit_persist_failed", { destinationId, message: (e as Error).message });
    }
  }

  /** Estimasi rute. Melempar IntegrationError bila penyedia tidak dapat dihubungi. */
  async route(from: { lat: number; lon: number }, to: { lat: number; lon: number }, mode: RouteMode): Promise<RouteResult> {
    const key = `osrm:${mode}:${coordKey(from.lat, from.lon, 5)}:${coordKey(to.lat, to.lon, 5)}`;
    const cached = await this.cache.get<RouteResult>(key);
    if (cached) return cached;
    const result = await this.flight.do(key, () => this.osrm.route(from, to, mode));
    // hasil "unavailable" yang berasal dari mode tak didukung tidak perlu di-cache lama
    await this.cache.set(key, "osrm", result, result.available ? ROUTE_TTL_MS : ROUTE_TTL_MS / 4);
    return result;
  }
}

function pick(p: NormalizedTransitPoint) {
  return { name: p.name, kind: p.kind, latitude: p.latitude, longitude: p.longitude, distanceMeters: p.distanceMeters };
}

const emptyMessage = (radius: number) =>
  `Tidak ada titik transit umum yang tercatat di OpenStreetMap dalam radius ${Math.round(radius / 1000)} km. Akses kemungkinan memerlukan kendaraan pribadi/sewaan atau ojek lokal — konfirmasikan dengan pengelola setempat.`;

function unavailableMessage(e: unknown) {
  if (e instanceof IntegrationError) {
    if (e.kind === "rate_limited") return "Layanan peta sedang membatasi permintaan. Coba lagi beberapa saat lagi.";
    if (e.kind === "timeout") return "Layanan peta tidak merespons tepat waktu. Coba lagi nanti.";
    if (e.kind === "offline") return "Integrasi peta dinonaktifkan pada lingkungan ini.";
  }
  return "Informasi transit sementara tidak tersedia.";
}
