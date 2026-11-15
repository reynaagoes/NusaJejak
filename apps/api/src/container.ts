import type { AppConfig } from "./config.js";
import { DbCache, MemoryCache, Throttle, type CacheStore } from "./lib/cache.js";
import { HttpClient, type FetchLike, type LogSink } from "./lib/http.js";
import type { Db } from "./lib/prisma.js";
import { OverpassAdapter } from "./integrations/overpass.js";
import { OsrmAdapter } from "./integrations/osrm.js";
import { WikipediaAdapter } from "./integrations/wikipedia.js";
import { LocationAccessService } from "./contexts/location/locationService.js";
import { DestinationService } from "./contexts/culture/destinationService.js";
import { ReferenceService } from "./contexts/culture/referenceService.js";
import { EventService } from "./contexts/culture/eventService.js";
import { ContributionService } from "./contexts/culture/contributionService.js";
import { AuthService } from "./services/authService.js";
import { FavoriteService } from "./services/favoriteService.js";

export interface ContainerOptions {
  /** fetch tiruan untuk pengujian integrasi tanpa jaringan */
  fetchImpl?: FetchLike;
  cache?: CacheStore;
  retryBaseMs?: number;
  persistLogs?: boolean;
}

export function buildContainer(db: Db, cfg: AppConfig, opts: ContainerOptions = {}) {
  const logSink: LogSink | undefined =
    opts.persistLogs === false
      ? undefined
      : (entry) => {
          void db.integrationLog.create({ data: entry }).catch(() => undefined);
        };
  const http = new HttpClient({
    userAgent: cfg.HTTP_USER_AGENT,
    timeoutMs: cfg.EXTERNAL_TIMEOUT_MS,
    offline: cfg.INTEGRATIONS_OFFLINE,
    fetchImpl: opts.fetchImpl,
    logSink,
    retryBaseMs: opts.retryBaseMs,
  });
  const cache = opts.cache ?? (cfg.NODE_ENV === "test" ? new MemoryCache() : new DbCache(db));

  const overpass = new OverpassAdapter(http, cfg.OVERPASS_URL, new Throttle(cfg.OVERPASS_MIN_INTERVAL_MS));
  const osrm = new OsrmAdapter(http, {
    driving: cfg.OSRM_DRIVING_URL || undefined,
    foot: cfg.OSRM_FOOT_URL || undefined,
  });
  const wikipedia = new WikipediaAdapter(
    http,
    cfg.WIKIPEDIA_LANGS.split(",").map((s) => s.trim()).filter(Boolean),
  );

  return {
    db,
    cfg,
    adapters: { overpass, osrm, wikipedia },
    location: new LocationAccessService(db, overpass, osrm, cache),
    destinations: new DestinationService(db),
    references: new ReferenceService(db, wikipedia),
    events: new EventService(db),
    contributions: new ContributionService(db),
    auth: new AuthService(db),
    favorites: new FavoriteService(db),
  };
}

export type Container = ReturnType<typeof buildContainer>;
