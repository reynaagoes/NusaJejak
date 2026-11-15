import { IntegrationError } from "./errors.js";
import { logger } from "./logger.js";

export interface IntegrationLogEntry {
  provider: string;
  operation: string;
  outcome: "success" | "error";
  durationMs: number;
  httpStatus?: number;
  message?: string;
}
export type LogSink = (entry: IntegrationLogEntry) => void;

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface HttpClientOptions {
  userAgent: string;
  timeoutMs: number;
  fetchImpl?: FetchLike;
  logSink?: LogSink;
  offline?: boolean;
  /** jeda dasar backoff (ms) — dapat diperkecil saat pengujian */
  retryBaseMs?: number;
}

export interface RequestOptions {
  provider: string;
  operation: string;
  url: string;
  init?: RequestInit;
  /** jumlah percobaan ulang untuk galat sementara (5xx / jaringan). Default 1. */
  retries?: number;
  /** status HTTP yang dianggap "bukan galat" dan dikembalikan apa adanya (mis. 400 dari OSRM). */
  acceptStatuses?: number[];
}

/**
 * Klien HTTP bersama untuk adaptor integrasi:
 * timeout terkonfigurasi, retry terbatas dengan backoff, deteksi rate-limit (429),
 * log terstruktur per panggilan, dan galat ter-normalisasi (IntegrationError).
 */
export class HttpClient {
  private fetchImpl: FetchLike;
  constructor(private opts: HttpClientOptions) {
    this.fetchImpl = opts.fetchImpl ?? ((i, init) => fetch(i, init));
  }

  async json<T = unknown>(req: RequestOptions): Promise<{ status: number; body: T }> {
    const { provider, operation } = req;
    if (this.opts.offline) {
      throw new IntegrationError(provider, "offline", "Integrasi eksternal dimatikan (INTEGRATIONS_OFFLINE)");
    }
    const retries = req.retries ?? 1;
    let attempt = 0;
    for (;;) {
      const started = Date.now();
      try {
        const res = await this.fetchImpl(req.url, {
          ...req.init,
          headers: {
            "User-Agent": this.opts.userAgent,
            Accept: "application/json",
            ...(req.init?.headers ?? {}),
          },
          signal: AbortSignal.timeout(this.opts.timeoutMs),
        });
        const durationMs = Date.now() - started;
        if (res.status === 429) {
          this.log({ provider, operation, outcome: "error", durationMs, httpStatus: 429, message: "rate limited" });
          throw new IntegrationError(provider, "rate_limited", "Penyedia membatasi jumlah permintaan", 429);
        }
        if (!res.ok && !(req.acceptStatuses ?? []).includes(res.status)) {
          this.log({ provider, operation, outcome: "error", durationMs, httpStatus: res.status });
          const err = new IntegrationError(provider, "http", `HTTP ${res.status}`, res.status);
          if (res.status >= 500 && attempt < retries) {
            attempt++;
            await sleep(this.backoff(attempt));
            continue;
          }
          throw err;
        }
        let body: T;
        try {
          body = (await res.json()) as T;
        } catch {
          this.log({ provider, operation, outcome: "error", durationMs, httpStatus: res.status, message: "invalid json" });
          throw new IntegrationError(provider, "invalid_response", "Respons bukan JSON yang valid", res.status);
        }
        this.log({ provider, operation, outcome: "success", durationMs, httpStatus: res.status });
        return { status: res.status, body };
      } catch (e) {
        if (e instanceof IntegrationError) throw e;
        const durationMs = Date.now() - started;
        const isTimeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
        this.log({
          provider,
          operation,
          outcome: "error",
          durationMs,
          message: isTimeout ? "timeout" : (e as Error)?.message,
        });
        if (attempt < retries) {
          attempt++;
          await sleep(this.backoff(attempt));
          continue;
        }
        throw new IntegrationError(
          provider,
          isTimeout ? "timeout" : "network",
          isTimeout ? `Melebihi batas waktu ${this.opts.timeoutMs} ms` : "Gagal menghubungi penyedia",
        );
      }
    }
  }

  private backoff(attempt: number) {
    return (this.opts.retryBaseMs ?? 400) * 2 ** (attempt - 1);
  }

  private log(entry: IntegrationLogEntry) {
    const level = entry.outcome === "success" ? "info" : "warn";
    logger[level]("integration_call", { ...entry });
    try {
      this.opts.logSink?.(entry);
    } catch {
      /* logging tidak boleh menggagalkan permintaan */
    }
  }
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
