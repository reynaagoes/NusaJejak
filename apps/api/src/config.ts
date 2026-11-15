import { z } from "zod";

const bool = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((v) => v === "true" || v === "1");

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL wajib diisi"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET minimal 16 karakter"),
  COOKIE_SECURE: bool,
  WEB_ORIGIN: z.string().default("http://localhost:3000"),
  HTTP_USER_AGENT: z.string().default("NusaJejak/0.1 (academic project)"),
  EXTERNAL_TIMEOUT_MS: z.coerce.number().int().min(500).max(60000).default(8000),
  INTEGRATIONS_OFFLINE: bool,
  OVERPASS_URL: z.string().url().default("https://overpass-api.de/api/interpreter"),
  OVERPASS_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(2000),
  OSRM_DRIVING_URL: z.string().url().default("https://router.project-osrm.org/route/v1/driving"),
  OSRM_FOOT_URL: z
    .string()
    .url()
    .or(z.literal(""))
    .default("https://routing.openstreetmap.de/routed-foot/route/v1/foot"),
  WIKIPEDIA_LANGS: z.string().default("id,en"),
});

export type AppConfig = z.infer<typeof schema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Konfigurasi tidak valid: ${issues}`);
  }
  const cfg = parsed.data;
  if (cfg.NODE_ENV === "production" && cfg.JWT_SECRET.startsWith("change-me")) {
    throw new Error("JWT_SECRET contoh tidak boleh dipakai di production");
  }
  return cfg;
}
