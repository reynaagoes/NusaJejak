import { z } from "zod";
import { IntegrationError } from "../lib/errors.js";
import type { HttpClient } from "../lib/http.js";

const summarySchema = z.object({
  type: z.string(),
  title: z.string(),
  extract: z.string().default(""),
  lang: z.string().optional(),
  thumbnail: z.object({ source: z.string() }).optional(),
  content_urls: z.object({ desktop: z.object({ page: z.string() }) }),
});

const searchSchema = z.object({
  query: z.object({ search: z.array(z.object({ title: z.string() })) }).optional(),
});

export interface WikiArticle {
  title: string;
  extract: string;
  url: string;
  lang: string;
  thumbnailUrl: string | null;
  license: string;
}

export const WIKIPEDIA_LICENSE = "CC BY-SA 4.0 — teks dari Wikipedia";
const MAX_EXTRACT = 1200;

/** Menerjemahkan ringkasan REST Wikipedia menjadi artikel ter-normalisasi; null bila tidak layak dipakai. */
export function translateSummary(raw: unknown, lang: string): WikiArticle | null {
  const parsed = summarySchema.safeParse(raw);
  if (!parsed.success) throw new IntegrationError("wikipedia", "invalid_response", "Struktur ringkasan Wikipedia tidak dikenal");
  const s = parsed.data;
  if (s.type === "disambiguation" || !s.extract.trim()) return null;
  const extract = s.extract.length > MAX_EXTRACT ? `${s.extract.slice(0, MAX_EXTRACT).replace(/\s+\S*$/, "")}…` : s.extract;
  return {
    title: s.title,
    extract,
    url: s.content_urls.desktop.page,
    lang: s.lang ?? lang,
    thumbnailUrl: s.thumbnail?.source ?? null,
    license: WIKIPEDIA_LICENSE,
  };
}

const GENERIC_WORDS = new Set(["desa", "kampung", "adat", "situs", "pulau", "village", "island", "suku", "danau", "gunung"]);

/** Hasil pencarian diterima hanya jika memuat kata khas dari nama destinasi. */
export function titleMatches(term: string, title: string): boolean {
  const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s]/g, " ");
  const t = norm(title);
  const words = norm(term)
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !GENERIC_WORDS.has(w));
  return words.length > 0 && words.some((w) => t.includes(w));
}

export class WikipediaAdapter {
  readonly provider = "wikipedia";
  constructor(
    private http: HttpClient,
    private langs: string[],
  ) {}

  private async summary(lang: string, title: string): Promise<WikiArticle | null> {
    const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}?redirect=true`;
    const { status, body } = await this.http.json({
      provider: this.provider,
      operation: "summary",
      url,
      acceptStatuses: [404],
    });
    if (status === 404) return null;
    return translateSummary(body, lang);
  }

  private async search(lang: string, term: string): Promise<string | null> {
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=1&srsearch=${encodeURIComponent(term)}`;
    const { body } = await this.http.json({ provider: this.provider, operation: "search", url });
    const parsed = searchSchema.safeParse(body);
    if (!parsed.success) throw new IntegrationError(this.provider, "invalid_response", "Struktur hasil pencarian tidak dikenal");
    return parsed.data.query?.search[0]?.title ?? null;
  }

  /**
   * Mencari artikel referensi. Prioritas: judul eksplisit pada bahasa yang diminta,
   * lalu pencarian nama pada bahasa Indonesia, kemudian bahasa cadangan.
   */
  async findArticle(opts: { title?: string | null; lang?: string; searchTerm: string }): Promise<WikiArticle | null> {
    if (opts.title) {
      const direct = await this.summary(opts.lang ?? this.langs[0] ?? "id", opts.title);
      if (direct) return direct;
    }
    for (const lang of this.langs) {
      const found = await this.search(lang, opts.searchTerm);
      // hindari menautkan artikel yang tidak berkaitan (mencegah informasi menyesatkan)
      if (!found || !titleMatches(opts.searchTerm, found)) continue;
      const art = await this.summary(lang, found);
      if (art) return art;
    }
    return null;
  }
}
