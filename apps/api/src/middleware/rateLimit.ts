import { rateLimit } from "express-rate-limit";

const message = (msg: string) => ({ error: { code: "RATE_LIMITED", message: msg } });

/** Pembatas laju untuk mencegah penyalahgunaan formulir publik. */
export function createLimiters(enabled: boolean) {
  const make = (windowMs: number, limit: number, msg: string) =>
    rateLimit({
      windowMs,
      limit,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      skip: () => !enabled,
      message: message(msg),
    });
  return {
    general: make(15 * 60_000, 1000, "Terlalu banyak permintaan, coba lagi nanti."),
    auth: make(15 * 60_000, 30, "Terlalu banyak percobaan masuk/daftar. Coba lagi dalam 15 menit."),
    forms: make(60 * 60_000, 40, "Terlalu banyak kiriman formulir. Coba lagi nanti."),
    external: make(60_000, 30, "Terlalu banyak permintaan peta/rute. Tunggu sebentar."),
  };
}
