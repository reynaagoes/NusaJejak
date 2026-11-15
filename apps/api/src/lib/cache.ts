import type { Prisma } from "@prisma/client";
import type { Db } from "./prisma.js";

export interface CacheStore {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, provider: string, value: T, ttlMs: number): Promise<void>;
}

/** Cache memori dengan TTL — dipakai untuk pengujian dan lapisan L1. */
export class MemoryCache implements CacheStore {
  private map = new Map<string, { value: unknown; expiresAt: number }>();
  constructor(private maxEntries = 500) {}

  async get<T>(key: string): Promise<T | null> {
    const hit = this.map.get(key);
    if (!hit) return null;
    if (hit.expiresAt < Date.now()) {
      this.map.delete(key);
      return null;
    }
    return hit.value as T;
  }

  async set<T>(key: string, _provider: string, value: T, ttlMs: number) {
    if (this.map.size >= this.maxEntries) {
      const first = this.map.keys().next().value;
      if (first !== undefined) this.map.delete(first);
    }
    this.map.set(key, { value, expiresAt: Date.now() + ttlMs });
  }
}

/** Cache dua lapis: memori (L1) + tabel IntegrationCache di PostgreSQL (L2). */
export class DbCache implements CacheStore {
  private l1 = new MemoryCache();
  constructor(private db: Db) {}

  async get<T>(key: string): Promise<T | null> {
    const l1 = await this.l1.get<T>(key);
    if (l1 !== null) return l1;
    const row = await this.db.integrationCache.findUnique({ where: { key } });
    if (!row || row.expiresAt < new Date()) return null;
    const ttl = row.expiresAt.getTime() - Date.now();
    await this.l1.set(key, row.provider, row.payload, Math.min(ttl, 5 * 60_000));
    return row.payload as T;
  }

  async set<T>(key: string, provider: string, value: T, ttlMs: number) {
    await this.l1.set(key, provider, value, Math.min(ttlMs, 5 * 60_000));
    const expiresAt = new Date(Date.now() + ttlMs);
    const payload = value as unknown as Prisma.InputJsonValue;
    await this.db.integrationCache.upsert({
      where: { key },
      create: { key, provider, payload, expiresAt },
      update: { payload, expiresAt, provider },
    });
  }
}

/** Menjamin jeda minimum antarpanggilan ke penyedia publik (etika penggunaan API). */
export class Throttle {
  private last = 0;
  private chain: Promise<unknown> = Promise.resolve();
  constructor(private minIntervalMs: number) {}

  run<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.chain.then(async () => {
      const wait = this.last + this.minIntervalMs - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      this.last = Date.now();
      return fn();
    });
    this.chain = next.catch(() => undefined);
    return next;
  }
}

/** Menggabungkan permintaan identik yang sedang berjalan (single-flight). */
export class SingleFlight {
  private inflight = new Map<string, Promise<unknown>>();
  do<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const existing = this.inflight.get(key);
    if (existing) return existing as Promise<T>;
    const p = fn().finally(() => this.inflight.delete(key));
    this.inflight.set(key, p);
    return p;
  }
}
