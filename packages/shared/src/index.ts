import { z } from "zod";

/* ------------------------------------------------------------------ */
/*  Enums & label (Bahasa Indonesia)                                   */
/* ------------------------------------------------------------------ */

export const ROLES = ["TRAVELER", "CONTRIBUTOR", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABEL: Record<Role, string> = {
  TRAVELER: "Wisatawan",
  CONTRIBUTOR: "Kontributor Lokal",
  ADMIN: "Admin",
};

export const CATEGORIES = [
  "KAMPUNG_ADAT",
  "SITUS_SEJARAH",
  "ALAM_BUDAYA",
  "RELIGI_RITUAL",
  "KERAJINAN",
] as const;
export type CulturalCategory = (typeof CATEGORIES)[number];
export const CATEGORY_LABEL: Record<CulturalCategory, string> = {
  KAMPUNG_ADAT: "Kampung Adat",
  SITUS_SEJARAH: "Situs Sejarah",
  ALAM_BUDAYA: "Alam & Budaya",
  RELIGI_RITUAL: "Religi & Ritual",
  KERAJINAN: "Kerajinan",
};

export const CONTENT_STATUSES = ["PENDING", "PUBLISHED", "REJECTED"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];
export const CONTENT_STATUS_LABEL: Record<ContentStatus, string> = {
  PENDING: "Menunggu Tinjauan",
  PUBLISHED: "Terbit",
  REJECTED: "Ditolak",
};

export const EVENT_STATUSES = ["DRAFT", "PUBLISHED", "CANCELLED"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];
export const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  DRAFT: "Draf",
  PUBLISHED: "Terbit",
  CANCELLED: "Dibatalkan",
};

export const TRANSIT_KINDS = [
  "BUS_STOP",
  "BUS_STATION",
  "TRAIN_STATION",
  "FERRY_TERMINAL",
  "AIRPORT",
  "OTHER",
] as const;
export type TransitKind = (typeof TRANSIT_KINDS)[number];
export const TRANSIT_KIND_LABEL: Record<TransitKind, string> = {
  BUS_STOP: "Halte Bus",
  BUS_STATION: "Terminal Bus",
  TRAIN_STATION: "Stasiun Kereta",
  FERRY_TERMINAL: "Pelabuhan / Dermaga",
  AIRPORT: "Bandara",
  OTHER: "Titik Transit Lain",
};

/**
 * Kelompok pulau (lapisan presentasi Jelajah Nusantara). Pemetaan provinsi -> kelompok
 * mengikuti pembagian administratif; tidak mengubah model domain.
 */
export const REGIONS = [
  {
    id: "sumatra",
    name: "Sumatra",
    intro: "Pulau besar di barat Nusantara beserta gugusan Kepulauan Riau dan Bangka Belitung.",
    provinces: ["Aceh", "Sumatera Utara", "Sumatera Barat", "Riau", "Kepulauan Riau", "Jambi", "Bengkulu", "Sumatera Selatan", "Kepulauan Bangka Belitung", "Lampung"],
  },
  {
    id: "jawa",
    name: "Jawa",
    intro: "Pulau terpadat di Indonesia, dari Banten di ujung barat hingga Jawa Timur dan Madura.",
    provinces: ["Banten", "DKI Jakarta", "Jawa Barat", "Jawa Tengah", "DI Yogyakarta", "Jawa Timur"],
  },
  {
    id: "kalimantan",
    name: "Kalimantan",
    intro: "Bagian Indonesia dari Pulau Borneo, dengan sungai-sungai besar dan hutan hujan tropis.",
    provinces: ["Kalimantan Barat", "Kalimantan Tengah", "Kalimantan Selatan", "Kalimantan Timur", "Kalimantan Utara"],
  },
  {
    id: "sulawesi",
    name: "Sulawesi",
    intro: "Pulau berbentuk khas dengan empat semenanjung, beserta kepulauan di sekitarnya.",
    provinces: ["Sulawesi Utara", "Gorontalo", "Sulawesi Tengah", "Sulawesi Barat", "Sulawesi Selatan", "Sulawesi Tenggara"],
  },
  {
    id: "bali-nusa-tenggara",
    name: "Bali & Nusa Tenggara",
    intro: "Rangkaian pulau dari Bali hingga Timor, membentang di selatan Nusantara.",
    provinces: ["Bali", "Nusa Tenggara Barat", "Nusa Tenggara Timur"],
  },
  {
    id: "maluku",
    name: "Maluku",
    intro: "Gugusan pulau di timur Nusantara yang dalam sejarah dikenal sebagai Kepulauan Rempah.",
    provinces: ["Maluku", "Maluku Utara"],
  },
  {
    id: "papua",
    name: "Papua",
    intro: "Bagian barat Pulau Papua dan pulau-pulau di sekitarnya, di ujung timur Indonesia.",
    provinces: ["Papua", "Papua Barat", "Papua Barat Daya", "Papua Tengah", "Papua Pegunungan", "Papua Selatan"],
  },
] as const;
export type RegionId = (typeof REGIONS)[number]["id"];
export const REGION_IDS = REGIONS.map((r) => r.id) as unknown as readonly [RegionId, ...RegionId[]];
export function regionOfProvince(province: string): RegionId | null {
  const p = province.trim().toLowerCase();
  return REGIONS.find((r) => r.provinces.some((x) => x.toLowerCase() === p))?.id ?? null;
}

/** Mode rute yang benar-benar didukung penyedia OSRM yang dikonfigurasi. */
export const ROUTE_MODES = ["driving", "foot"] as const;
export type RouteMode = (typeof ROUTE_MODES)[number];
export const ROUTE_MODE_LABEL: Record<RouteMode, string> = {
  driving: "Kendaraan bermotor (mobil)",
  foot: "Jalan kaki",
};

/* ------------------------------------------------------------------ */
/*  Skema validasi input                                               */
/* ------------------------------------------------------------------ */

const trimmed = (min: number, max: number, msg?: string) =>
  z
    .string({ required_error: msg ?? "Wajib diisi" })
    .trim()
    .min(min, msg ?? `Minimal ${min} karakter`)
    .max(max, `Maksimal ${max} karakter`);

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(\+62|62|0)8[0-9]{7,12}$/, "Gunakan nomor ponsel Indonesia, mis. 081234567890");

export const registerSchema = z.object({
  name: trimmed(2, 80, "Nama minimal 2 karakter"),
  email: z.string().trim().toLowerCase().email("Email tidak valid").max(120),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter")
    .max(72, "Kata sandi maksimal 72 karakter")
    .regex(/[A-Za-z]/, "Kata sandi harus memuat huruf")
    .regex(/[0-9]/, "Kata sandi harus memuat angka"),
  role: z.enum(["TRAVELER", "CONTRIBUTOR"]).default("TRAVELER"),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi").max(72),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const profileUpdateSchema = z.object({
  name: trimmed(2, 80).optional(),
  phone: z.union([phoneSchema, z.literal("")]).optional(),
});
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const destinationQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  province: z.string().trim().max(80).optional(),
  category: z.enum(CATEGORIES).optional(),
  region: z.enum(REGION_IDS).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(9),
});
export type DestinationQuery = z.infer<typeof destinationQuerySchema>;

const optionalUrl = z
  .union([z.string().trim().url("URL tidak valid").max(500).regex(/^https:\/\//, "Gunakan URL https"), z.literal("")])
  .optional()
  .transform((v) => (v ? v : undefined));

export const contributionSchema = z.object({
  destinationId: z.string().min(1, "Pilih destinasi"),
  title: trimmed(5, 120, "Judul minimal 5 karakter"),
  body: trimmed(80, 5000, "Cerita minimal 80 karakter"),
  source: trimmed(5, 300, "Sebutkan asal informasi (minimal 5 karakter)"),
  imageUrl: optionalUrl,
});
export type ContributionInput = z.input<typeof contributionSchema>;

export const moderationSchema = z.object({
  status: z.enum(["PUBLISHED", "REJECTED"]),
  reviewNote: z.string().trim().max(500).optional(),
});
export type ModerationInput = z.infer<typeof moderationSchema>;

export const reportSchema = z.object({
  reason: trimmed(10, 500, "Jelaskan alasan laporan (minimal 10 karakter)"),
});

export const reportResolutionSchema = z.object({
  status: z.enum(["RESOLVED", "DISMISSED"]),
  hideStory: z.boolean().default(false),
});

const eventBase = z.object({
  destinationId: z.string().min(1, "Pilih destinasi"),
  title: trimmed(5, 120, "Judul minimal 5 karakter"),
  description: trimmed(30, 4000, "Deskripsi minimal 30 karakter"),
  meetingPoint: trimmed(3, 200, "Titik kumpul wajib diisi"),
  startAt: z.coerce.date({ invalid_type_error: "Tanggal mulai tidak valid" }),
  endAt: z.coerce.date({ invalid_type_error: "Tanggal selesai tidak valid" }),
  capacity: z.coerce.number().int().min(1).max(1000).nullable().optional(),
  status: z.enum(EVENT_STATUSES).default("PUBLISHED"),
});

export const eventCreateSchema = eventBase.refine((v) => v.endAt > v.startAt, {
  message: "Waktu selesai harus setelah waktu mulai",
  path: ["endAt"],
});
export type EventCreateInput = z.input<typeof eventCreateSchema>;

export const eventUpdateSchema = eventBase.partial().refine(
  (v) => !(v.startAt && v.endAt) || v.endAt > v.startAt,
  { message: "Waktu selesai harus setelah waktu mulai", path: ["endAt"] },
);

export const eventQuerySchema = z.object({
  destinationId: z.string().optional(),
  q: z.string().trim().max(80).optional(),
  upcoming: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v !== "false"),
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

export const eventRegistrationSchema = z.object({
  fullName: trimmed(2, 80, "Nama lengkap wajib diisi"),
  email: z.string().trim().toLowerCase().email("Email tidak valid").max(120),
  phone: phoneSchema,
  participants: z.coerce.number().int().min(1, "Minimal 1 peserta").max(10, "Maksimal 10 peserta per pendaftaran"),
  note: z.string().trim().max(500).optional(),
  agree: z.literal(true, { errorMap: () => ({ message: "Anda perlu menyetujui ketentuan peserta" }) }),
});
export type EventRegistrationInput = z.input<typeof eventRegistrationSchema>;

export const favoriteSchema = z.object({ destinationId: z.string().min(1) });

const lat = z.coerce.number().min(-90).max(90);
const lon = z.coerce.number().min(-180).max(180);

export const nearbyTransitQuerySchema = z.object({
  lat,
  lon,
  radius: z.coerce.number().int().min(200).max(30000).default(5000),
});

export const routeQuerySchema = z.object({
  fromLat: lat,
  fromLon: lon,
  toLat: lat,
  toLon: lon,
  mode: z.enum(ROUTE_MODES).default("driving"),
});

export const destinationAdminSchema = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan tanda hubung")
    .max(80),
  name: trimmed(2, 120),
  province: trimmed(2, 80),
  regency: trimmed(2, 80),
  category: z.enum(CATEGORIES),
  summary: trimmed(20, 300),
  overview: trimmed(40, 6000),
  etiquette: z.array(z.string().trim().min(3).max(300)).max(15).default([]),
  latitude: lat,
  longitude: lon,
  coverImageUrl: optionalUrl,
  coverCredit: z.string().trim().max(300).optional(),
  wikipediaTitle: z.string().trim().max(200).optional(),
  wikipediaLang: z.enum(["id", "en"]).default("id"),
  isPublished: z.boolean().default(true),
});
export const destinationAdminUpdateSchema = destinationAdminSchema.partial();

/* ------------------------------------------------------------------ */
/*  DTO respons API                                                    */
/* ------------------------------------------------------------------ */

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface UserDTO {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  createdAt: string;
}

export interface DestinationCardDTO {
  id: string;
  slug: string;
  name: string;
  province: string;
  regency: string;
  category: CulturalCategory;
  summary: string;
  coverImageUrl: string | null;
  coverCredit: string | null;
  isSample: boolean;
  latitude: number;
  longitude: number;
}

export interface StoryHighlightDTO extends CulturalStoryDTO {
  destination: { id: string; name: string; slug: string; province: string; coverImageUrl: string | null };
}

export interface DestinationDetailDTO extends DestinationCardDTO {
  overview: string;
  etiquette: string[];
  wikipediaTitle: string | null;
  images: { id: string; url: string; caption: string | null; credit: string | null }[];
  stories: CulturalStoryDTO[];
  upcomingEvents: EventSummaryDTO[];
  isFavorite?: boolean;
}

export interface CulturalStoryDTO {
  id: string;
  title: string;
  body: string;
  source: string;
  imageUrl: string | null;
  authorName: string | null;
  createdAt: string;
}

export interface ContributionDTO {
  id: string;
  title: string;
  body: string;
  source: string;
  imageUrl: string | null;
  status: ContentStatus;
  reviewNote: string | null;
  createdAt: string;
  destination: { id: string; name: string; slug: string };
  contributor?: { id: string; name: string };
}

export interface EventSummaryDTO {
  id: string;
  title: string;
  description: string;
  meetingPoint: string;
  startAt: string;
  endAt: string;
  capacity: number | null;
  registeredCount: number;
  spotsLeft: number | null;
  status: EventStatus;
  isSample: boolean;
  registrationOpen: boolean;
  destination: { id: string; name: string; slug: string; province: string };
  organizer: { id: string; name: string };
}

export interface EventDetailDTO extends EventSummaryDTO {
  myRegistration?: { id: string; status: string; participants: number; createdAt: string } | null;
  isOwner?: boolean;
}

export interface RegistrationDTO {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  participants: number;
  note: string | null;
  status: string;
  createdAt: string;
}

/** Hasil standar Location & Transit Access Context. */
export interface TransitPointDTO {
  id: string;
  name: string | null;
  kind: TransitKind;
  latitude: number;
  longitude: number;
  distanceMeters: number;
}

export interface RouteEstimateDTO {
  available: true;
  mode: RouteMode;
  modeLabel: string;
  provider: string;
  distanceMeters: number;
  durationSeconds: number;
  geometry: { type: "LineString"; coordinates: [number, number][] };
}

export interface RouteUnavailableDTO {
  available: false;
  mode: RouteMode;
  reason: string;
}

export interface DestinationAccessDTO {
  location: { latitude: number; longitude: number; name: string };
  transit: {
    status: "ok" | "empty" | "unavailable";
    source: "cache" | "live" | "stored";
    fetchedAt: string | null;
    radiusMeters: number;
    points: TransitPointDTO[];
    message?: string;
  };
  supportedRouteModes: { mode: RouteMode; label: string }[];
  attribution: string;
}

export interface WikipediaReferenceDTO {
  status: "ok" | "not_found" | "unavailable";
  title?: string;
  extract?: string;
  url?: string;
  lang?: string;
  thumbnailUrl?: string | null;
  license?: string;
  fetchedAt?: string;
  message?: string;
}

/** Kontrak eksternal (Customer–Supplier) untuk konsumen pihak lain. */
export interface PublicActivitySummaryDTO {
  id: string;
  title: string;
  destinationName: string;
  province: string;
  startAt: string;
  endAt: string;
  spotsLeft: number | null;
  detailUrl: string;
}
